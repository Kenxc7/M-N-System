/**
 * M&N Card — Shared Supabase Client, Auth Helper & Multi-Tenant Card Context
 * Works cleanly in localStorage demo fallback mode when js/config.js is not configured.
 */
(() => {
  'use strict';

  const MEDIA_BUCKET = 'mn-media';
  const STORAGE_BASE_THEMES = new Set([
    'pastel-aura',
    'midnight-velvet',
    'matcha-cream',
    'rose-quartz',
  ]);
  const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;

  const configured = Boolean(
    window.MNConfigUtils?.isConfigured?.() &&
    window.supabase &&
    typeof window.supabase.createClient === 'function'
  );

  let client = null;
  if (configured) {
    try {
      const cfg = window.MN_CONFIG;
      client = window.supabase.createClient(cfg.SUPABASE_URL.trim(), cfg.SUPABASE_ANON_KEY.trim(), {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      });
    } catch (err) {
      console.warn('[AppAuth] Failed to initialize Supabase client; falling back to local mode.', err);
      client = null;
    }
  }

  let cachedSession = null;
  let cachedUserProfile = null;
  let sessionResolved = false;

  const isValidSlug = (slug) => SLUG_REGEX.test(String(slug || '').trim().toLowerCase());

  const getQuerySlug = () => {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = (params.get('u') || '').trim().toLowerCase();
      return raw || '';
    } catch {
      return '';
    }
  };

  /**
   * Validates that a redirect target is a safe relative path (blocks open redirects).
   */
  const safeNextUrl = (rawNext, fallback = 'index.html') => {
    const val = String(rawNext || '').trim();
    if (!val) return fallback;
    if (val.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(val) || val.startsWith('/')) {
      return fallback;
    }
    if (!/^(index\.html|admin\.html|login\.html|\?)/i.test(val)) {
      return fallback;
    }
    return val;
  };

  const getSession = async (forceRefresh = false) => {
    if (!client) {
      cachedSession = null;
      sessionResolved = true;
      return null;
    }
    if (sessionResolved && !forceRefresh) return cachedSession;
    try {
      const { data, error } = await client.auth.getSession();
      if (error) {
        cachedSession = null;
      } else {
        cachedSession = data?.session || null;
      }
    } catch {
      cachedSession = null;
    }
    sessionResolved = true;
    return cachedSession;
  };

  const getCurrentUser = async () => {
    const session = await getSession();
    return session?.user || null;
  };

  const getCurrentProfile = async (forceRefresh = false) => {
    if (!client) return null;
    const session = await getSession(forceRefresh);
    if (!session?.user?.id) {
      cachedUserProfile = null;
      return null;
    }
    if (cachedUserProfile && !forceRefresh && cachedUserProfile.user_id === session.user.id) {
      return cachedUserProfile;
    }
    try {
      const { data, error } = await client
        .from('profiles')
        .select('id, user_id, slug, display_name, handle, role, status, is_verified, theme_id')
        .eq('user_id', session.user.id)
        .maybeSingle();
      if (error) {
        cachedUserProfile = null;
        return null;
      }
      cachedUserProfile = data || null;
      return cachedUserProfile;
    } catch {
      cachedUserProfile = null;
      return null;
    }
  };

  const getUserRole = async () => {
    const prof = await getCurrentProfile();
    return prof?.role || null;
  };

  const canEdit = (targetProfile) => {
    if (!targetProfile) return !client; // Local demo mode is editable
    if (!cachedSession?.user?.id) return false;
    if (cachedUserProfile?.role === 'admin') return true;
    return Boolean(targetProfile.user_id && targetProfile.user_id === cachedSession.user.id);
  };

  const signOut = async () => {
    if (client) {
      try {
        await client.auth.signOut();
      } catch {
        // Clear local cache even if network sign-out fails
      }
    }
    cachedSession = null;
    cachedUserProfile = null;
    sessionResolved = true;
  };

  const invokeFunction = async (fnName, payload = {}, { requireAuth = false } = {}) => {
    if (!client) {
      return { ok: false, error: 'Supabase is not configured yet — update js/config.js.' };
    }
    try {
      const cfg = window.MN_CONFIG;
      const base = cfg.SUPABASE_URL.trim().replace(/\/+$/, '');
      const headers = {
        'Content-Type': 'application/json',
        apikey: cfg.SUPABASE_ANON_KEY.trim(),
      };

      const session = await getSession();
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      } else if (requireAuth) {
        return { ok: false, error: 'Please sign in to continue.' };
      }

      const res = await fetch(`${base}/functions/v1/${encodeURIComponent(fnName)}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      let json = null;
      try {
        json = await res.json();
      } catch {
        json = null;
      }

      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          error: json?.error || `Request failed (${res.status}).`,
        };
      }

      return json || { ok: true };
    } catch {
      return { ok: false, error: 'Network error. Please check your connection and try again.' };
    }
  };

  const extractStoragePathFromUrl = (publicUrl) => {
    if (!publicUrl || typeof publicUrl !== 'string') return null;
    const marker = `/storage/v1/object/public/${MEDIA_BUCKET}/`;
    const idx = publicUrl.indexOf(marker);
    if (idx === -1) return null;
    return decodeURIComponent(publicUrl.slice(idx + marker.length).split('?')[0]);
  };

  const uploadMediaBlob = async (profileId, section, blobOrFile) => {
    if (!client || !profileId) {
      throw new Error('Supabase Storage is not available.');
    }
    const mime = blobOrFile.type || 'image/jpeg';
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const uuid = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    const path = `${profileId}/${section}/${uuid}.${ext}`;

    const { error } = await client.storage.from(MEDIA_BUCKET).upload(path, blobOrFile, {
      contentType: mime,
      upsert: false,
      cacheControl: '31536000',
    });

    if (error) {
      throw new Error(error.message || 'Image upload failed.');
    }

    const { data } = client.storage.from(MEDIA_BUCKET).getPublicUrl(path);
    if (!data?.publicUrl) {
      throw new Error('Could not resolve uploaded image URL.');
    }
    return data.publicUrl;
  };

  const removeMediaByUrl = async (publicUrl) => {
    if (!client || !publicUrl) return;
    const path = extractStoragePathFromUrl(publicUrl);
    if (!path) return;
    try {
      await client.storage.from(MEDIA_BUCKET).remove([path]);
    } catch {
      // Non-fatal orphan cleanup failure
    }
  };

  const applyThemeSilently = (themeId) => {
    if (themeId && STORAGE_BASE_THEMES.has(themeId)) {
      document.documentElement.dataset.theme = themeId;
    }
  };

  if (client) {
    client.auth.onAuthStateChange((_event, nextSession) => {
      cachedSession = nextSession || null;
      sessionResolved = true;
      if (!nextSession?.user?.id) {
        cachedUserProfile = null;
      }
    });
  }

  /* ========================================================================
     Multi-Tenant Card Context (for index.html?u=<slug>)
     ======================================================================== */
  const cardState = {
    mode: 'local', // 'local' | 'active' | 'unclaimed' | 'suspended' | 'not-found' | 'error'
    isSupabaseMode: false,
    slug: '',
    profile: null,
    socials: null,
    moments: null,
    notebookPages: null,
    gameAccounts: null,
    audioPreferences: null,
    isOwner: false,
    isAdmin: false,
    canEdit: true,
    errorMessage: '',
  };

  const syncBodyMode = () => {
    if (!document.body) return;
    document.body.dataset.mode = cardState.canEdit ? 'edit' : 'view';
  };

  let bootstrapPromise = null;

  const isIndexCardPage = () => {
    const path = (window.location.pathname || '').toLowerCase();
    if (path.endsWith('/login.html') || path.endsWith('/admin.html')) return false;
    return true;
  };

  const runBootstrap = async () => {
    if (!isIndexCardPage() || !client) {
      cardState.mode = 'local';
      cardState.isSupabaseMode = false;
      cardState.canEdit = true;
      cardState.isOwner = false;
      cardState.isAdmin = false;
      syncBodyMode();
      return cardState;
    }

    const querySlug = getQuerySlug();
    const showcaseSlug = String(window.MN_CONFIG?.DEFAULT_SHOWCASE_SLUG || '').trim().toLowerCase();
    const targetSlug = querySlug || showcaseSlug;

    await getSession();
    const viewerProfile = await getCurrentProfile();
    cardState.isAdmin = viewerProfile?.role === 'admin';

    // No ?u= and no configured showcase slug -> keep clean local demo mode (with subtle Sign In link available)
    if (!targetSlug) {
      cardState.mode = 'local';
      cardState.isSupabaseMode = false;
      cardState.canEdit = true;
      cardState.isOwner = false;
      syncBodyMode();
      return cardState;
    }

    if (!isValidSlug(targetSlug)) {
      cardState.mode = 'not-found';
      cardState.isSupabaseMode = true;
      cardState.slug = targetSlug;
      cardState.canEdit = false;
      syncBodyMode();
      return cardState;
    }

    try {
      const { data: profileRow, error: profileErr } = await client
        .from('profiles')
        .select('*')
        .eq('slug', targetSlug)
        .maybeSingle();

      if (profileErr) {
        console.warn('[AppCard] Profile fetch error; showing offline/error state.', profileErr);
        cardState.mode = 'error';
        cardState.isSupabaseMode = true;
        cardState.slug = targetSlug;
        cardState.canEdit = false;
        cardState.errorMessage = 'Unable to reach M&N Card right now. Please try again.';
        syncBodyMode();
        return cardState;
      }

      if (!profileRow) {
        cardState.mode = 'not-found';
        cardState.isSupabaseMode = true;
        cardState.slug = targetSlug;
        cardState.canEdit = false;
        syncBodyMode();
        return cardState;
      }

      cardState.isSupabaseMode = true;
      cardState.slug = profileRow.slug;
      cardState.profile = profileRow;
      cardState.isOwner = Boolean(cachedSession?.user?.id && profileRow.user_id === cachedSession.user.id);
      cardState.canEdit = Boolean(cardState.isOwner || cardState.isAdmin);
      window.AppAuth.isOwner = cardState.isOwner || cardState.isAdmin;

      // Apply card owner's saved theme (visitor overrides remain local-only when viewing)
      let visitorHasLocalTheme = false;
      try {
        visitorHasLocalTheme = Boolean(window.localStorage.getItem('profile_theme_v1'));
      } catch {
        visitorHasLocalTheme = false;
      }
      if (!visitorHasLocalTheme && profileRow.theme_id) {
        applyThemeSilently(profileRow.theme_id);
      } else if (cardState.canEdit && profileRow.theme_id) {
        applyThemeSilently(profileRow.theme_id);
      }

      if (profileRow.status === 'unclaimed') {
        cardState.mode = 'unclaimed';
        cardState.canEdit = false;
        syncBodyMode();
        return cardState;
      }

      if (profileRow.status === 'suspended' && !cardState.isAdmin) {
        cardState.mode = 'suspended';
        cardState.canEdit = false;
        syncBodyMode();
        return cardState;
      }

      // Active card (or admin previewing suspended card): fetch all child tables in parallel
      const [socialsRes, momentsRes, notebookRes, gamesRes, audioRes] = await Promise.all([
        client.from('socials').select('*').eq('profile_id', profileRow.id).order('sort_order', { ascending: true }),
        client.from('moments').select('*').eq('profile_id', profileRow.id).order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        client.from('notebook_pages').select('*').eq('profile_id', profileRow.id).order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        client.from('game_accounts').select('*').eq('profile_id', profileRow.id).order('sort_order', { ascending: true }),
        client.from('audio_preferences').select('*').eq('profile_id', profileRow.id).maybeSingle(),
      ]);

      cardState.socials = socialsRes.data || [];
      cardState.moments = momentsRes.data || [];
      cardState.notebookPages = notebookRes.data || [];
      cardState.gameAccounts = gamesRes.data || [];
      cardState.audioPreferences = audioRes.data || null;
      cardState.mode = profileRow.status === 'suspended' ? 'suspended' : 'active';
      syncBodyMode();

      try {
        window.dispatchEvent(new CustomEvent('mn:card-ready', { detail: cardState }));
      } catch {
        // Ignore
      }
      return cardState;
    } catch (err) {
      console.warn('[AppCard] Unexpected bootstrap failure.', err);
      cardState.mode = 'error';
      cardState.isSupabaseMode = true;
      cardState.slug = targetSlug;
      cardState.canEdit = false;
      cardState.errorMessage = 'Unable to load this card right now.';
      syncBodyMode();
      return cardState;
    }
  };

  window.mnSupabase = client;
  window.AppAuth = {
    isConfigured: () => Boolean(client),
    getClient: () => client,
    getSession,
    getCurrentUser,
    getCurrentProfile,
    getUserRole,
    canEdit,
    signOut,
    safeNextUrl,
    invokeFunction,
    uploadMediaBlob,
    removeMediaByUrl,
    isOwner: false,
  };

  window.AppCard = {
    state: cardState,
    ready: () => {
      if (!bootstrapPromise) {
        bootstrapPromise = runBootstrap();
      }
      return bootstrapPromise;
    },
    getQuerySlug,
    isValidSlug,
    syncBodyMode,
    setProfilePatch: (patch) => {
      if (cardState.profile && patch) {
        cardState.profile = { ...cardState.profile, ...patch };
      }
    },
  };
})();
