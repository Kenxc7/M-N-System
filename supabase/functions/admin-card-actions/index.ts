// Supabase Edge Function: admin-card-actions
// Admin-verified action router for inventory management, emails, claim code regen,
// suspension, verification, reset-to-unclaimed, and card deletion.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CODE_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ALLOWED_STATUS_FILTER = new Set(['all', 'unclaimed', 'active', 'suspended']);

function buildCorsHeaders(req: Request): Record<string, string> {
  const allowedRaw = (Deno.env.get('ALLOWED_ORIGINS') ?? '').trim();
  const reqOrigin = req.headers.get('Origin') ?? '';
  let allowOrigin = '*';

  if (allowedRaw) {
    const allowedList = allowedRaw.split(',').map((s) => s.trim()).filter(Boolean);
    if (allowedList.includes(reqOrigin)) {
      allowOrigin = reqOrigin;
    } else {
      allowOrigin = allowedList[0] ?? '*';
    }
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

function jsonResponse(body: Record<string, unknown>, status: number, corsHeaders: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function generateClaimCode(): string {
  const buf = new Uint8Array(8);
  crypto.getRandomValues(buf);
  let chars = '';
  for (let i = 0; i < 8; i++) {
    chars += CODE_CHARSET[buf[i] % CODE_CHARSET.length];
  }
  return `MN-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

function normalizeClaimCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

async function hashClaimCode(saltHex: string, rawCode: string, pepper: string): Promise<string> {
  const normalized = normalizeClaimCode(rawCode);
  const input = new TextEncoder().encode(`${saltHex}:${normalized}:${pepper}`);
  const digest = await crypto.subtle.digest('SHA-256', input);
  return bytesToHex(new Uint8Array(digest));
}

async function buildOwnerEmailMap(adminClient: ReturnType<typeof createClient>): Promise<Map<string, string>> {
  const emailMap = new Map<string, string>();
  let page = 1;
  const perPage = 1000;

  while (page <= 10) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage });
    if (error || !data?.users?.length) break;
    for (const user of data.users) {
      if (user.id && user.email) {
        emailMap.set(user.id, user.email);
      }
    }
    if (data.users.length < perPage) break;
    page += 1;
  }

  return emailMap;
}

async function deleteProfileStorageFolder(
  adminClient: ReturnType<typeof createClient>,
  profileId: string,
): Promise<void> {
  const sections = ['banner', 'avatar', 'moments', 'notebook'];
  const toRemove: string[] = [];

  // List top-level entries inside {profileId}/
  const { data: rootItems } = await adminClient.storage.from('mn-media').list(profileId, { limit: 100 });
  if (rootItems) {
    for (const item of rootItems) {
      if (!item.id) {
        // Folder
        const folderPath = `${profileId}/${item.name}`;
        const { data: nested } = await adminClient.storage.from('mn-media').list(folderPath, { limit: 500 });
        if (nested) {
          for (const file of nested) {
            if (file.name) toRemove.push(`${folderPath}/${file.name}`);
          }
        }
      } else if (item.name) {
        toRemove.push(`${profileId}/${item.name}`);
      }
    }
  }

  // Fallback check known sections in case list() omits empty-id markers
  for (const section of sections) {
    const folderPath = `${profileId}/${section}`;
    const { data: nested } = await adminClient.storage.from('mn-media').list(folderPath, { limit: 500 });
    if (nested) {
      for (const file of nested) {
        const full = `${folderPath}/${file.name}`;
        if (file.name && !toRemove.includes(full)) toRemove.push(full);
      }
    }
  }

  if (toRemove.length > 0) {
    await adminClient.storage.from('mn-media').remove(toRemove);
  }
}

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405, corsHeaders);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const pepper = Deno.env.get('CLAIM_CODE_PEPPER') ?? '';

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ ok: false, error: 'Server configuration is incomplete.' }, 500, corsHeaders);
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    return jsonResponse({ ok: false, error: 'Authentication required.' }, 401, corsHeaders);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const token = authHeader.slice(7).trim();
  const { data: userData, error: userErr } = await adminClient.auth.getUser(token);
  if (userErr || !userData?.user) {
    return jsonResponse({ ok: false, error: 'Invalid or expired session.' }, 401, corsHeaders);
  }

  const callerId = userData.user.id;
  const { data: adminProfile, error: roleErr } = await adminClient
    .from('profiles')
    .select('id, role')
    .eq('user_id', callerId)
    .maybeSingle();

  if (roleErr || !adminProfile || adminProfile.role !== 'admin') {
    return jsonResponse({ ok: false, error: 'Admin privileges required.' }, 403, corsHeaders);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400, corsHeaders);
  }

  const action = String(body.action ?? '').trim();

  // --------------------------------------------------------------------------
  // Action: list_cards
  // --------------------------------------------------------------------------
  if (action === 'list_cards') {
    const search = String(body.search ?? '').trim().toLowerCase();
    const rawStatus = String(body.status ?? 'all').toLowerCase();
    const statusFilter = ALLOWED_STATUS_FILTER.has(rawStatus) ? rawStatus : 'all';
    const sort = String(body.sort ?? 'newest').toLowerCase();
    const page = Math.max(1, Number.parseInt(String(body.page ?? '1'), 10) || 1);
    const pageSize = Math.min(100, Math.max(5, Number.parseInt(String(body.pageSize ?? '15'), 10) || 15));

    const { data: allProfiles, error: listErr } = await adminClient
      .from('profiles')
      .select('id, user_id, slug, display_name, handle, avatar_url, role, status, is_verified, theme_id, visits_count, claimed_at, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (listErr) {
      return jsonResponse({ ok: false, error: 'Failed to load card inventory.' }, 500, corsHeaders);
    }

    const emailMap = await buildOwnerEmailMap(adminClient);
    const rows = allProfiles ?? [];

    // Compute live KPI totals across all cards
    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);
    const startOfTodayMs = startOfToday.getTime();

    const kpis = {
      total: rows.length,
      unclaimed: 0,
      active: 0,
      suspended: 0,
      unclaimedToday: 0,
    };

    for (const r of rows) {
      if (r.status === 'unclaimed') {
        kpis.unclaimed += 1;
        if (new Date(r.created_at).getTime() >= startOfTodayMs) {
          kpis.unclaimedToday += 1;
        }
      } else if (r.status === 'active') {
        kpis.active += 1;
      } else if (r.status === 'suspended') {
        kpis.suspended += 1;
      }
    }

    const enriched = rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      slug: r.slug,
      displayName: r.display_name,
      handle: r.handle,
      avatarUrl: r.avatar_url ?? null,
      avatar_url: r.avatar_url ?? null,
      ownerEmail: r.user_id ? (emailMap.get(r.user_id) ?? null) : null,
      role: r.role,
      status: r.status,
      isVerified: Boolean(r.is_verified),
      themeId: r.theme_id,
      visitsCount: r.visits_count ?? 0,
      claimedAt: r.claimed_at,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));

    // Filter
    let filtered = enriched;
    if (statusFilter !== 'all') {
      filtered = filtered.filter((c) => c.status === statusFilter);
    }
    if (search) {
      filtered = filtered.filter((c) => {
        const hay = `${c.slug} ${c.displayName} ${c.handle} ${c.ownerEmail ?? ''}`.toLowerCase();
        return hay.includes(search);
      });
    }

    // Sort
    if (sort === 'oldest') {
      filtered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else if (sort === 'slug') {
      filtered.sort((a, b) => a.slug.localeCompare(b.slug));
    } else {
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    const totalFiltered = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * pageSize;
    const items = filtered.slice(startIdx, startIdx + pageSize);

    return jsonResponse(
      {
        ok: true,
        items,
        kpis,
        pagination: {
          page: safePage,
          pageSize,
          total: totalFiltered,
          totalPages,
        },
      },
      200,
      corsHeaders,
    );
  }

  // Remaining actions require target profileId
  const profileId = String(body.profileId ?? '').trim();
  if (!profileId) {
    return jsonResponse({ ok: false, error: 'Missing profileId.' }, 400, corsHeaders);
  }

  const { data: target, error: targetErr } = await adminClient
    .from('profiles')
    .select('id, user_id, slug, role, status, is_verified')
    .eq('id', profileId)
    .maybeSingle();

  if (targetErr || !target) {
    return jsonResponse({ ok: false, error: 'Card not found.' }, 404, corsHeaders);
  }

  // --------------------------------------------------------------------------
  // Action: regen_code (unclaimed only)
  // --------------------------------------------------------------------------
  if (action === 'regen_code') {
    if (target.status !== 'unclaimed') {
      return jsonResponse({ ok: false, error: 'Claim codes can only be regenerated for unclaimed slots.' }, 409, corsHeaders);
    }

    const claimCode = generateClaimCode();
    const saltBytes = new Uint8Array(16);
    crypto.getRandomValues(saltBytes);
    const saltHex = bytesToHex(saltBytes);
    const codeHash = await hashClaimCode(saltHex, claimCode, pepper);

    const { error: upsertErr } = await adminClient
      .from('card_claims')
      .upsert(
        {
          profile_id: target.id,
          claim_code_hash: codeHash,
          claim_code_salt: saltHex,
          failed_attempts: 0,
          locked_until: null,
          used_at: null,
        },
        { onConflict: 'profile_id' },
      );

    if (upsertErr) {
      return jsonResponse({ ok: false, error: 'Failed to regenerate claim code.' }, 500, corsHeaders);
    }

    await adminClient.from('admin_audit_logs').insert({
      admin_id: callerId,
      target_profile_id: target.id,
      action: 'regenerate_code',
      metadata: { slug: target.slug },
    });

    return jsonResponse(
      { ok: true, profileId: target.id, slug: target.slug, claimCode },
      200,
      corsHeaders,
    );
  }

  // --------------------------------------------------------------------------
  // Action: set_status (active <-> suspended)
  // --------------------------------------------------------------------------
  if (action === 'set_status') {
    const nextStatus = String(body.status ?? '');
    if (nextStatus !== 'active' && nextStatus !== 'suspended') {
      return jsonResponse({ ok: false, error: 'Status must be "active" or "suspended".' }, 400, corsHeaders);
    }
    if (target.status === 'unclaimed') {
      return jsonResponse({ ok: false, error: 'Unclaimed cards cannot be suspended or activated directly.' }, 409, corsHeaders);
    }
    if (target.role === 'admin' && nextStatus === 'suspended') {
      return jsonResponse({ ok: false, error: 'Cannot suspend an admin account.' }, 403, corsHeaders);
    }

    const { error: updErr } = await adminClient
      .from('profiles')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', target.id);

    if (updErr) {
      return jsonResponse({ ok: false, error: 'Failed to update card status.' }, 500, corsHeaders);
    }

    await adminClient.from('admin_audit_logs').insert({
      admin_id: callerId,
      target_profile_id: target.id,
      action: nextStatus === 'suspended' ? 'suspend' : 'reactivate',
      metadata: { slug: target.slug },
    });

    return jsonResponse({ ok: true, profileId: target.id, status: nextStatus }, 200, corsHeaders);
  }

  // --------------------------------------------------------------------------
  // Action: toggle_verified
  // --------------------------------------------------------------------------
  if (action === 'toggle_verified') {
    const nextVerified = !target.is_verified;
    const { error: updErr } = await adminClient
      .from('profiles')
      .update({ is_verified: nextVerified, updated_at: new Date().toISOString() })
      .eq('id', target.id);

    if (updErr) {
      return jsonResponse({ ok: false, error: 'Failed to update verified badge.' }, 500, corsHeaders);
    }

    await adminClient.from('admin_audit_logs').insert({
      admin_id: callerId,
      target_profile_id: target.id,
      action: 'toggle_verified',
      metadata: { slug: target.slug, isVerified: nextVerified },
    });

    return jsonResponse({ ok: true, profileId: target.id, isVerified: nextVerified }, 200, corsHeaders);
  }

  // --------------------------------------------------------------------------
  // Action: send_reset (triggers standard Supabase recovery email)
  // --------------------------------------------------------------------------
  if (action === 'send_reset') {
    if (!target.user_id) {
      return jsonResponse({ ok: false, error: 'This card has no linked owner email yet.' }, 409, corsHeaders);
    }
    const { data: ownerData, error: ownerErr } = await adminClient.auth.admin.getUserById(target.user_id);
    const ownerEmail = ownerData?.user?.email;
    if (ownerErr || !ownerEmail) {
      return jsonResponse({ ok: false, error: 'Could not locate owner email address.' }, 404, corsHeaders);
    }

    const redirectTo = typeof body.redirectTo === 'string' && body.redirectTo.startsWith('http')
      ? body.redirectTo
      : undefined;

    const publicClient = createClient(supabaseUrl, anonKey || serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: resetErr } = await publicClient.auth.resetPasswordForEmail(
      ownerEmail,
      redirectTo ? { redirectTo } : undefined,
    );

    if (resetErr) {
      return jsonResponse({ ok: false, error: resetErr.message || 'Failed to send reset email.' }, 500, corsHeaders);
    }

    await adminClient.from('admin_audit_logs').insert({
      admin_id: callerId,
      target_profile_id: target.id,
      action: 'send_reset',
      metadata: { slug: target.slug },
    });

    return jsonResponse({ ok: true, message: 'Password recovery email sent.' }, 200, corsHeaders);
  }

  // --------------------------------------------------------------------------
  // Action: reset_to_unclaimed (requires confirmSlug exact match)
  // --------------------------------------------------------------------------
  if (action === 'reset_to_unclaimed') {
    const confirmSlug = String(body.confirmSlug ?? '').trim().toLowerCase();
    if (confirmSlug !== target.slug) {
      return jsonResponse({ ok: false, error: 'Confirmation slug does not match.' }, 400, corsHeaders);
    }
    if (target.role === 'admin') {
      return jsonResponse({ ok: false, error: 'Cannot reset an admin profile.' }, 403, corsHeaders);
    }

    const clearContent = body.clearContent !== false;
    if (clearContent) {
      await Promise.all([
        adminClient.from('socials').delete().eq('profile_id', target.id),
        adminClient.from('moments').delete().eq('profile_id', target.id),
        adminClient.from('notebook_pages').delete().eq('profile_id', target.id),
        adminClient.from('game_accounts').delete().eq('profile_id', target.id),
        adminClient.from('audio_preferences').delete().eq('profile_id', target.id),
      ]);
      await deleteProfileStorageFolder(adminClient, target.id);
    }

    const resetPatch: Record<string, unknown> = {
      user_id: null,
      status: 'unclaimed',
      claimed_at: null,
      is_verified: false,
      updated_at: new Date().toISOString(),
    };
    if (clearContent) {
      resetPatch.display_name = 'M&N Card';
      resetPatch.handle = `@${target.slug}`;
      resetPatch.welcome_badge = '';
      resetPatch.note_bio = '';
      resetPatch.banner_url = null;
      resetPatch.avatar_url = null;
      resetPatch.visits_count = 0;
      resetPatch.followers_count = 0;
      resetPatch.likes_count = 0;
    }

    const { error: updErr } = await adminClient
      .from('profiles')
      .update(resetPatch)
      .eq('id', target.id);

    if (updErr) {
      return jsonResponse({ ok: false, error: 'Failed to reset card slot.' }, 500, corsHeaders);
    }

    const claimCode = generateClaimCode();
    const saltBytes = new Uint8Array(16);
    crypto.getRandomValues(saltBytes);
    const saltHex = bytesToHex(saltBytes);
    const codeHash = await hashClaimCode(saltHex, claimCode, pepper);

    await adminClient
      .from('card_claims')
      .upsert(
        {
          profile_id: target.id,
          claim_code_hash: codeHash,
          claim_code_salt: saltHex,
          failed_attempts: 0,
          locked_until: null,
          used_at: null,
        },
        { onConflict: 'profile_id' },
      );

    await adminClient.from('admin_audit_logs').insert({
      admin_id: callerId,
      target_profile_id: target.id,
      action: 'reset_to_unclaimed',
      metadata: { slug: target.slug, clearContent },
    });

    return jsonResponse(
      { ok: true, profileId: target.id, slug: target.slug, claimCode },
      200,
      corsHeaders,
    );
  }

  // --------------------------------------------------------------------------
  // Action: delete_card (requires confirmSlug exact match)
  // --------------------------------------------------------------------------
  if (action === 'delete_card') {
    const confirmSlug = String(body.confirmSlug ?? '').trim().toLowerCase();
    if (confirmSlug !== target.slug) {
      return jsonResponse({ ok: false, error: 'Confirmation slug does not match.' }, 400, corsHeaders);
    }
    if (target.role === 'admin') {
      return jsonResponse({ ok: false, error: 'Cannot delete an admin profile.' }, 403, corsHeaders);
    }

    const deleteAuthUser = Boolean(body.deleteAuthUser);
    const oldUserId = target.user_id;

    await deleteProfileStorageFolder(adminClient, target.id);

    // Log before cascade deletes target_profile_id reference
    await adminClient.from('admin_audit_logs').insert({
      admin_id: callerId,
      target_profile_id: target.id,
      action: 'delete_card',
      metadata: { slug: target.slug, deleteAuthUser },
    });

    const { error: delErr } = await adminClient
      .from('profiles')
      .delete()
      .eq('id', target.id);

    if (delErr) {
      return jsonResponse({ ok: false, error: 'Failed to delete card.' }, 500, corsHeaders);
    }

    if (deleteAuthUser && oldUserId) {
      const { count } = await adminClient
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', oldUserId);

      if ((count ?? 0) === 0) {
        try {
          await adminClient.auth.admin.deleteUser(oldUserId);
        } catch {
          // Non-fatal cleanup error
        }
      }
    }

    return jsonResponse({ ok: true, deletedSlug: target.slug }, 200, corsHeaders);
  }

  return jsonResponse({ ok: false, error: `Unknown action "${action}".` }, 400, corsHeaders);
});
