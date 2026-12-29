// Supabase Edge Function: claim-card
// Public endpoint with lockout rate-limiting, constant-time hash comparison,
// atomic profile linking, and Auth user rollback safety on failure.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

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

function hexToBytes(hex: string): Uint8Array | null {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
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

function buildHandleFromName(displayName: string, fallbackSlug: string): string {
  const cleaned = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 24);
  return cleaned ? `@${cleaned}` : `@${fallbackSlug}`;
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
  const pepper = Deno.env.get('CLAIM_CODE_PEPPER') ?? '';
  const autoConfirmEnv = (Deno.env.get('AUTO_CONFIRM_CLAIM_EMAIL') ?? 'true').toLowerCase();
  const autoConfirmEmail = autoConfirmEnv !== 'false' && autoConfirmEnv !== '0';

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ ok: false, error: 'Server configuration is incomplete.' }, 500, corsHeaders);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400, corsHeaders);
  }

  const slug = String(body.slug ?? '').trim().toLowerCase();
  const claimCode = String(body.claimCode ?? '').trim();
  const displayName = String(body.displayName ?? '').trim().slice(0, 40);
  const email = String(body.email ?? '').trim().toLowerCase();
  const password = String(body.password ?? '');
  const rawProfileType = body.profile_type ?? body.profileType;

  let requestedProfileType: 'personal' | 'business' | null = null;
  if (rawProfileType !== undefined && rawProfileType !== null && String(rawProfileType).trim() !== '') {
    const normalizedType = String(rawProfileType).trim().toLowerCase();
    if (normalizedType !== 'personal' && normalizedType !== 'business') {
      return jsonResponse(
        { ok: false, error: 'Invalid profile mode. Please choose Personal or Business.' },
        400,
        corsHeaders,
      );
    }
    requestedProfileType = normalizedType;
  }

  if (!SLUG_REGEX.test(slug)) {
    return jsonResponse({ ok: false, error: 'Invalid card slug.' }, 400, corsHeaders);
  }
  const normalizedCode = normalizeClaimCode(claimCode);
  if (normalizedCode.length < 6) {
    return jsonResponse({ ok: false, error: 'Please enter a valid claim code.' }, 400, corsHeaders);
  }
  if (!displayName || displayName.length > 40) {
    return jsonResponse({ ok: false, error: 'Display name must be between 1 and 40 characters.' }, 400, corsHeaders);
  }
  if (!EMAIL_REGEX.test(email)) {
    return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400, corsHeaders);
  }
  if (password.length < 8) {
    return jsonResponse({ ok: false, error: 'Password must be at least 8 characters long.' }, 400, corsHeaders);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Fetch profile slot (gracefully detect whether 002_business_mode.sql columns exist)
  let hasBusinessCols = true;
  let profile: {
    id: string;
    slug: string;
    status: string;
    user_id: string | null;
    profile_type?: string | null;
    business_meta?: Record<string, unknown> | null;
  } | null = null;

  const fullProfileRes = await adminClient
    .from('profiles')
    .select('id, slug, status, user_id, profile_type, business_meta')
    .eq('slug', slug)
    .maybeSingle();

  if (fullProfileRes.error) {
    const code = String(fullProfileRes.error.code ?? '');
    const msg = String(fullProfileRes.error.message ?? '').toLowerCase();
    const missingBizCol = code === '42703' || msg.includes('profile_type') || msg.includes('business_meta');
    if (missingBizCol) {
      hasBusinessCols = false;
      const baseRes = await adminClient
        .from('profiles')
        .select('id, slug, status, user_id')
        .eq('slug', slug)
        .maybeSingle();
      if (baseRes.error) {
        return jsonResponse({ ok: false, error: 'Unable to look up card right now.' }, 500, corsHeaders);
      }
      profile = baseRes.data;
    } else {
      return jsonResponse({ ok: false, error: 'Unable to look up card right now.' }, 500, corsHeaders);
    }
  } else {
    profile = fullProfileRes.data;
  }

  if (!profile) {
    return jsonResponse({ ok: false, error: 'Card not found.' }, 404, corsHeaders);
  }
  if (profile.status !== 'unclaimed' || profile.user_id !== null) {
    return jsonResponse({ ok: false, error: 'This card has already been claimed.' }, 409, corsHeaders);
  }

  const validatedProfileType: 'personal' | 'business' =
    requestedProfileType ?? (profile.profile_type === 'business' ? 'business' : 'personal');

  // 2. Fetch private claim record
  const { data: claim, error: claimErr } = await adminClient
    .from('card_claims')
    .select('profile_id, claim_code_hash, claim_code_salt, failed_attempts, locked_until')
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (claimErr || !claim || !claim.claim_code_hash || !claim.claim_code_salt) {
    return jsonResponse({ ok: false, error: 'Claim code is not available for this card. Contact support.' }, 409, corsHeaders);
  }

  // 3. Check lockout window
  if (claim.locked_until) {
    const lockedUntilMs = new Date(claim.locked_until).getTime();
    const nowMs = Date.now();
    if (Number.isFinite(lockedUntilMs) && lockedUntilMs > nowMs) {
      const waitMins = Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 60000));
      return jsonResponse(
        {
          ok: false,
          error: `Too many invalid attempts. Please wait ${waitMins} minute${waitMins === 1 ? '' : 's'} and try again.`,
        },
        429,
        corsHeaders,
      );
    }
  }

  // 4. Verify hash in constant time
  const expectedBytes = hexToBytes(claim.claim_code_hash);
  const candidateHex = await hashClaimCode(claim.claim_code_salt, claimCode, pepper);
  const candidateBytes = hexToBytes(candidateHex);

  const isMatch = Boolean(expectedBytes && candidateBytes && constantTimeEqual(expectedBytes, candidateBytes));

  if (!isMatch) {
    const nextAttempts = (claim.failed_attempts ?? 0) + 1;
    const isNowLocked = nextAttempts >= MAX_FAILED_ATTEMPTS;
    const lockUntil = isNowLocked
      ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000).toISOString()
      : null;

    await adminClient
      .from('card_claims')
      .update({
        failed_attempts: nextAttempts,
        locked_until: lockUntil,
      })
      .eq('profile_id', profile.id);

    if (isNowLocked) {
      return jsonResponse(
        {
          ok: false,
          error: `Invalid claim code. Card locked for ${LOCKOUT_MINUTES} minutes due to too many attempts.`,
        },
        429,
        corsHeaders,
      );
    }

    const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - nextAttempts);
    return jsonResponse(
      {
        ok: false,
        error: `Invalid claim code. Attempts remaining: ${remaining}`,
      },
      401,
      corsHeaders,
    );
  }

  // 5. Create Auth user
  const { data: createdUserData, error: createUserErr } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: autoConfirmEmail,
    user_metadata: { display_name: displayName, card_slug: slug },
  });

  if (createUserErr || !createdUserData?.user) {
    const msg = (createUserErr?.message ?? '').toLowerCase();
    if (msg.includes('already') || msg.includes('exists') || msg.includes('registered')) {
      return jsonResponse(
        { ok: false, error: 'An account with this email already exists. Please use another email or sign in.' },
        409,
        corsHeaders,
      );
    }
    return jsonResponse(
      { ok: false, error: createUserErr?.message || 'Could not create owner account.' },
      500,
      corsHeaders,
    );
  }

  const newUserId = createdUserData.user.id;
  const nowIso = new Date().toISOString();

  // 6. Atomically link profile (guard against race condition)
  // Never copy buyer's private login email into public business_meta.email.
  const updatePayload: Record<string, unknown> = {
    user_id: newUserId,
    status: 'active',
    display_name: displayName,
    handle: buildHandleFromName(displayName, slug),
    claimed_at: nowIso,
    updated_at: nowIso,
  };

  if (hasBusinessCols) {
    updatePayload.profile_type = validatedProfileType;
    const existingMeta = profile.business_meta && typeof profile.business_meta === 'object'
      ? profile.business_meta
      : null;
    if (validatedProfileType === 'business' && (!existingMeta || Object.keys(existingMeta).length === 0)) {
      updatePayload.business_meta = {
        servicesTitle: 'Services & Price List',
        services: [],
        payments: [],
      };
    }
  }

  const { data: linkedProfile, error: linkErr } = await adminClient
    .from('profiles')
    .update(updatePayload)
    .eq('id', profile.id)
    .eq('status', 'unclaimed')
    .is('user_id', null)
    .select('id, slug')
    .maybeSingle();

  if (linkErr || !linkedProfile) {
    // Rollback safety: remove orphaned Auth account immediately
    try {
      await adminClient.auth.admin.deleteUser(newUserId);
    } catch {
      // Best-effort rollback
    }
    return jsonResponse(
      { ok: false, error: 'This card was just claimed by another session. Please refresh.' },
      409,
      corsHeaders,
    );
  }

  // 7. Wipe claim code hash & salt immediately after successful claim
  await adminClient
    .from('card_claims')
    .update({
      used_at: nowIso,
      claim_code_hash: null,
      claim_code_salt: null,
      failed_attempts: 0,
      locked_until: null,
    })
    .eq('profile_id', profile.id);

  // 8. Audit log
  await adminClient.from('admin_audit_logs').insert({
    admin_id: null,
    target_profile_id: profile.id,
    action: 'claim_card',
    metadata: {
      slug: profile.slug,
      profile_type: validatedProfileType,
      autoConfirmed: autoConfirmEmail,
    },
  });

  return jsonResponse(
    {
      ok: true,
      slug: profile.slug,
      profile_type: validatedProfileType,
      autoConfirmed: autoConfirmEmail,
    },
    200,
    corsHeaders,
  );
});
