// Supabase Edge Function: admin-create-card
// Creates single or batch unclaimed NFC/QR card slots with one-time claim codes.
// Only hashes + per-slot random salts are stored in card_claims; plain codes are returned ONCE.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const RESERVED_SLUGS = new Set([
  'admin',
  'login',
  'api',
  'app',
  'www',
  'auth',
  'index',
  'support',
  'mncard',
]);
const ALLOWED_THEMES = new Set([
  'pastel-aura',
  'midnight-velvet',
  'matcha-cream',
  'rose-quartz',
]);
const CODE_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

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

function validateSlug(slug: string): string | null {
  if (!SLUG_REGEX.test(slug)) {
    return `Invalid slug "${slug}". Use 1–40 lowercase letters, numbers, or hyphens (no leading/trailing hyphen).`;
  }
  if (RESERVED_SLUGS.has(slug)) {
    return `Slug "${slug}" is reserved and cannot be used.`;
  }
  return null;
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

  // Verify caller JWT and admin role in profiles
  const token = authHeader.slice(7).trim();
  const { data: userData, error: userErr } = await adminClient.auth.getUser(token);
  if (userErr || !userData?.user) {
    // Fallback check via anon client if needed
    const fallbackClient = anonKey ? createClient(supabaseUrl, anonKey, { auth: { persistSession: false } }) : null;
    if (!fallbackClient) {
      return jsonResponse({ ok: false, error: 'Invalid or expired session.' }, 401, corsHeaders);
    }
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

  const mode = String(body.mode ?? 'single');
  const starterTheme = typeof body.starterTheme === 'string' && ALLOWED_THEMES.has(body.starterTheme)
    ? body.starterTheme
    : 'pastel-aura';

  const requestedSlugs: string[] = [];

  if (mode === 'single') {
    const slug = String(body.slug ?? '').trim().toLowerCase();
    const err = validateSlug(slug);
    if (err) {
      return jsonResponse({ ok: false, error: err }, 400, corsHeaders);
    }
    requestedSlugs.push(slug);
  } else if (mode === 'batch') {
    const prefix = String(body.prefix ?? 'mn-').trim().toLowerCase();
    const startNumber = Number.parseInt(String(body.startNumber ?? '1'), 10);
    const quantity = Number.parseInt(String(body.quantity ?? '1'), 10);
    const padLengthRaw = Number.parseInt(String(body.padLength ?? '3'), 10);
    const padLength = Number.isFinite(padLengthRaw) ? Math.min(8, Math.max(1, padLengthRaw)) : 3;

    if (!Number.isFinite(startNumber) || startNumber < 0 || startNumber > 999999) {
      return jsonResponse({ ok: false, error: 'Start number must be between 0 and 999999.' }, 400, corsHeaders);
    }
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 50) {
      return jsonResponse({ ok: false, error: 'Batch quantity must be between 1 and 50.' }, 400, corsHeaders);
    }

    for (let i = 0; i < quantity; i++) {
      const numStr = String(startNumber + i).padStart(padLength, '0');
      const candidate = `${prefix}${numStr}`;
      const err = validateSlug(candidate);
      if (err) {
        return jsonResponse({ ok: false, error: err }, 400, corsHeaders);
      }
      requestedSlugs.push(candidate);
    }
  } else {
    return jsonResponse({ ok: false, error: 'Invalid mode. Use "single" or "batch".' }, 400, corsHeaders);
  }

  // Deduplicate check inside request
  if (new Set(requestedSlugs).size !== requestedSlugs.length) {
    return jsonResponse({ ok: false, error: 'Duplicate slugs detected in request.' }, 400, corsHeaders);
  }

  // Check existing slugs in DB
  const { data: existingRows, error: existErr } = await adminClient
    .from('profiles')
    .select('slug')
    .in('slug', requestedSlugs);

  if (existErr) {
    return jsonResponse({ ok: false, error: 'Failed to verify slug availability.' }, 500, corsHeaders);
  }

  if (existingRows && existingRows.length > 0) {
    const taken = existingRows.map((r: { slug: string }) => r.slug).join(', ');
    return jsonResponse({ ok: false, error: `These slug(s) already exist: ${taken}` }, 409, corsHeaders);
  }

  const createdCards: Array<{ profileId: string; slug: string; claimCode: string; createdAt: string }> = [];

  for (const slug of requestedSlugs) {
    const claimCode = generateClaimCode();
    const saltBytes = new Uint8Array(16);
    crypto.getRandomValues(saltBytes);
    const saltHex = bytesToHex(saltBytes);
    const codeHash = await hashClaimCode(saltHex, claimCode, pepper);

    const { data: profile, error: insertProfileErr } = await adminClient
      .from('profiles')
      .insert({
        slug,
        user_id: null,
        status: 'unclaimed',
        role: 'user',
        theme_id: starterTheme,
        display_name: 'M&N Card',
        handle: `@${slug}`,
      })
      .select('id, slug, created_at')
      .single();

    if (insertProfileErr || !profile) {
      return jsonResponse(
        {
          ok: false,
          error: insertProfileErr?.message || `Failed to create card slot "${slug}".`,
          cards: createdCards,
        },
        500,
        corsHeaders,
      );
    }

    const { error: insertClaimErr } = await adminClient
      .from('card_claims')
      .insert({
        profile_id: profile.id,
        claim_code_hash: codeHash,
        claim_code_salt: saltHex,
        failed_attempts: 0,
        locked_until: null,
        used_at: null,
      });

    if (insertClaimErr) {
      // Roll back the orphaned profile row
      await adminClient.from('profiles').delete().eq('id', profile.id);
      return jsonResponse(
        {
          ok: false,
          error: `Failed to store claim hash for "${slug}".`,
          cards: createdCards,
        },
        500,
        corsHeaders,
      );
    }

    await adminClient.from('admin_audit_logs').insert({
      admin_id: callerId,
      target_profile_id: profile.id,
      action: 'create_card_slot',
      metadata: { slug: profile.slug, mode, starterTheme },
    });

    createdCards.push({
      profileId: profile.id,
      slug: profile.slug,
      claimCode,
      createdAt: profile.created_at,
    });
  }

  return jsonResponse({ ok: true, cards: createdCards }, 201, corsHeaders);
});
