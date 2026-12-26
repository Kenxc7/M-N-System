/**
 * M&N Card — Public Frontend Configuration
 * ONLY public/publishable values belong here.
 * NEVER place SUPABASE_SERVICE_ROLE_KEY, CLAIM_CODE_PEPPER, or passwords in this file.
 */
(() => {
  'use strict';

  window.MN_CONFIG = {
    // Example: 'https://abcdefghijklmnopqrst.supabase.co'
    SUPABASE_URL: 'https://zxqxkwfaypsaawkgcxuo.supabase.co',
    // Example: 'eyJhbGciOi...' (Supabase publishable / anon key)
    SUPABASE_ANON_KEY: 'sb_publishable_G35QHr6TLEybCmz-P20KLQ_ws8y67XA',
    // Optional canonical base URL for printed NFC/QR links (include trailing slash)
    // Example: 'https://kenxc7.github.io/mn-card/'
    // Leave empty to auto-resolve from window.location.origin + current folder path.
    SITE_BASE_URL: 'https://kenxc7.github.io/M-N-System/',
    // Optional slug to load when visiting index.html with no ?u=<slug> query param.
    DEFAULT_SHOWCASE_SLUG: '',
  };

  const isPlaceholder = (val) => {
    const s = String(val || '').trim();
    if (!s) return true;
    return (
      s.includes('<YOUR-') ||
      s.includes('YOUR_SUPABASE') ||
      s.includes('your-project') ||
      s === 'REPLACE_ME'
    );
  };

  const isConfigured = () => {
    const cfg = window.MN_CONFIG || {};
    if (isPlaceholder(cfg.SUPABASE_URL) || isPlaceholder(cfg.SUPABASE_ANON_KEY)) {
      return false;
    }
    try {
      const parsed = new URL(cfg.SUPABASE_URL);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  };

  const resolveBaseUrl = () => {
    const cfg = window.MN_CONFIG || {};
    const custom = String(cfg.SITE_BASE_URL || '').trim();
    if (custom) {
      return custom.endsWith('/') ? custom : `${custom}/`;
    }

    try {
      const { origin, pathname } = window.location;
      const folder = pathname.replace(/\/[^/]*$/, '/');
      return `${origin}${folder}`;
    } catch {
      return './';
    }
  };

  /**
   * Resolves a clean NFC/QR card URL strictly using ?u=<slug> (never includes Claim Codes).
   */
  const resolveCardUrl = (slug) => {
    const clean = String(slug || '').trim().toLowerCase();
    const base = resolveBaseUrl();
    if (!clean) return base;
    return `${base}?u=${encodeURIComponent(clean)}`;
  };

  const resolveCardRelativeUrl = (slug) => {
    const clean = String(slug || '').trim().toLowerCase();
    return clean ? `index.html?u=${encodeURIComponent(clean)}` : 'index.html';
  };

  window.MNConfigUtils = {
    isConfigured,
    resolveBaseUrl,
    resolveCardUrl,
    resolveCardRelativeUrl,
  };
  window.resolveCardUrl = resolveCardUrl;
})();
