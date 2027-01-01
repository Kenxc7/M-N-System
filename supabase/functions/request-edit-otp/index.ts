// Supabase Edge Function: request-edit-otp
// Public CORS-safe endpoint (deploy with --no-verify-jwt).
// Privacy-preserving: verifies ownership (or admin role) server-side and sends a
// 6-digit email OTP ONLY on match with shouldCreateUser: false. Returns the exact
// same generic 200 message whether or not the email matches to prevent enumeration.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENERIC_OK_MESSAGE = 'If that email matches this card, a 6-digit code has been sent.';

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

  // 3. Only dispatch OTP when email matches owner or admin
  if (matched) {
    try {
      const otpClient = createClient(supabaseUrl, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { error: otpErr } = await otpClient.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false },
      });
      if (otpErr) {
        const errStatus = Number((otpErr as { status?: number }).status ?? 0);
        const errMsg = String(otpErr.message ?? '').toLowerCase();
        if (errStatus === 429 || errMsg.includes('rate limit') || errMsg.includes('too many') || errMsg.includes('security purposes')) {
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
