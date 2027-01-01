// Supabase Edge Function: request-edit-otp
// Public CORS-safe endpoint (deploy with --no-verify-jwt).
// Privacy-preserving Magic Link (with optional 6-digit OTP token when template includes {{ .Token }}):
// verifies ownership (or admin role) server-side, validates emailRedirectTo strictly against
// ALLOWED_ORIGINS / SITE_BASE_URL, sends implicit-flow signInWithOtp ONLY on match with
// shouldCreateUser: false, and returns the exact same generic HTTP 200 message either way.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_FALLBACK_BASE = 'https://kenxc7.github.io/M-N-System/';
const GENERIC_OK_MESSAGE = 'If that email matches this card, we sent an edit link to your inbox.';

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

function constantTimeEqualEmail(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a.trim().toLowerCase());
  const bb = enc.encode(b.trim().toLowerCase());
  const maxLen = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

function normalizeIndexPath(rawPathname: string): string {
  const clean = (rawPathname || '/').replace(/\/{2,}/g, '/');
  if (/\/index\.html$/i.test(clean)) return clean;
  if (clean.endsWith('/')) return `${clean}index.html`;
  return `${clean}/index.html`;
}

function buildSafeRedirectUrl(rawRedirectBase: unknown, slug: string): string {
  const allowedEnv = (Deno.env.get('ALLOWED_ORIGINS') ?? '').trim();
  const siteBaseEnv = (Deno.env.get('SITE_BASE_URL') ?? '').trim();

  const allowedOrigins = new Set<string>();
  if (allowedEnv) {
    for (const item of allowedEnv.split(',')) {
      const trimmed = item.trim().replace(/\/+$/, '');
      if (!trimmed) continue;
      try {
        allowedOrigins.add(new URL(trimmed).origin);
      } catch {
        // Ignore malformed env entry
      }
    }
  }

  let fallbackUrl = DEFAULT_FALLBACK_BASE;
  if (siteBaseEnv) {
    try {
      const parsedSite = new URL(siteBaseEnv);
      allowedOrigins.add(parsedSite.origin);
      fallbackUrl = `${parsedSite.origin}${normalizeIndexPath(parsedSite.pathname)}`;
    } catch {
      // Keep default fallback
    }
  }

  if (allowedOrigins.size === 0) {
    try {
      allowedOrigins.add(new URL(DEFAULT_FALLBACK_BASE).origin);
    } catch {
      // Ignore
    }
  }

  if (typeof rawRedirectBase === 'string' && rawRedirectBase.trim()) {
    try {
      const candidate = new URL(rawRedirectBase.trim());
      const proto = candidate.protocol.toLowerCase();
      const host = candidate.hostname.toLowerCase();
      const isLocalHttp = proto === 'http:' && (host === 'localhost' || host === '127.0.0.1');
      const isAllowedProto = proto === 'https:' || isLocalHttp;
      if (isAllowedProto && allowedOrigins.has(candidate.origin)) {
        return `${candidate.origin}${normalizeIndexPath(candidate.pathname)}?u=${encodeURIComponent(slug)}`;
      }
    } catch {
      // Reject malformed redirectBase and use safe fallback below
    }
  }

  const fb = new URL(fallbackUrl);
  return `${fb.origin}${normalizeIndexPath(fb.pathname)}?u=${encodeURIComponent(slug)}`;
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
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? serviceRoleKey;

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ ok: false, error: 'Server configuration is incomplete.' }, 500, corsHeaders);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400, corsHeaders);
  }

  const slug = String(body.slug ?? '').trim().toLowerCase();
  const email = String(body.email ?? '').trim().toLowerCase();

  if (!SLUG_REGEX.test(slug)) {
    return jsonResponse({ ok: false, error: 'Invalid card link.' }, 400, corsHeaders);
  }

  if (!email || email.length > 160 || !EMAIL_REGEX.test(email)) {
    return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400, corsHeaders);
  }

  const emailRedirectTo = buildSafeRedirectUrl(body.redirectBase, slug);

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Look up target card profile
  const { data: profile } = await adminClient
    .from('profiles')
    .select('id, slug, user_id, status')
    .eq('slug', slug)
    .maybeSingle();

  let matched = false;

  if (profile) {
    // 2a. Check card owner (active cards only)
    if (profile.status === 'active' && profile.user_id) {
      try {
        const { data: ownerRes } = await adminClient.auth.admin.getUserById(profile.user_id);
        const ownerEmail = ownerRes?.user?.email ?? '';
        if (ownerEmail && constantTimeEqualEmail(ownerEmail, email)) {
          matched = true;
        }
      } catch {
        // Silently stay unmatched to preserve anti-enumeration
      }
    }

    // 2b. Check Super Admin accounts (allowed for active and suspended cards)
    if (!matched && (profile.status === 'active' || profile.status === 'suspended')) {
      try {
        const { data: adminRows } = await adminClient
          .from('profiles')
          .select('user_id')
          .eq('role', 'admin')
          .not('user_id', 'is', null)
          .limit(25);

        for (const row of adminRows ?? []) {
          if (!row?.user_id) continue;
          try {
            const { data: admUser } = await adminClient.auth.admin.getUserById(row.user_id);
            const admEmail = admUser?.user?.email ?? '';
            if (admEmail && constantTimeEqualEmail(admEmail, email)) {
              matched = true;
              break;
            }
          } catch {
            // Continue checking remaining admins silently
          }
        }
      } catch {
        // Silently stay unmatched
      }
    }
  }

  // 3. Only dispatch Magic Link / OTP when email matches owner or admin
  // Explicitly use flowType: "implicit" because Edge Functions have no PKCE localStorage verifier.
  if (matched) {
    try {
      const otpClient = createClient(supabaseUrl, anonKey, {
        auth: {
          flowType: 'implicit',
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });
      const { error: otpErr } = await otpClient.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: false,
          emailRedirectTo,
        },
      });
      if (otpErr) {
        const errStatus = Number((otpErr as { status?: number }).status ?? 0);
        const errMsg = String(otpErr.message ?? '').toLowerCase();
        if (
          errStatus === 429 ||
          errMsg.includes('rate limit') ||
          errMsg.includes('too many') ||
          errMsg.includes('security purposes')
        ) {
          return jsonResponse(
            { ok: false, error: 'Too many requests. Please wait a minute before trying again.' },
            429,
            corsHeaders,
          );
        }
      }
    } catch {
      // Return generic OK below so enumeration signals never leak
    }
  }

  // 4. Generic privacy-safe response whether matched or not
  return jsonResponse({ ok: true, message: GENERIC_OK_MESSAGE }, 200, corsHeaders);
});
