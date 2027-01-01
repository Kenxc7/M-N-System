(() => {
  'use strict';

  const BANNER_STORAGE_KEY = 'profile_custom_banner_v1';
  const NOTEBOOK_STORAGE_KEY = 'profile_memory_book_v1';
  const THEME_STORAGE_KEY = 'profile_theme_v1';
  const MOMENTS_STORAGE_KEY = 'profile_moments_v1';
  const PROFILE_STORAGE_KEY = 'profile_identity_v1';
  const SOCIALS_STORAGE_KEY = 'profile_socials_v1';
  const STATS_STORAGE_KEY = 'profile_stats_v1';
  const GAMES_STORAGE_KEY = 'profile_game_accounts_v1';
  const VISIT_SESSION_KEY = 'mn_visit_counted_session_v1';
  const DEFAULT_VISIT_COOLDOWN_MS = 30 * 60 * 1000;
  const DEFAULT_STATS_RECORD = {
    visits: 128,
    followers: 11,
    likes: 6,
    hasFollowed: false,
    hasLiked: false,
    lastVisitAt: null,
    updatedAt: null,
  };
  const AUDIO_TRACK_STORAGE_KEY = 'profile_selected_track_v1';
  const AUDIO_LIKED_STORAGE_KEY = 'profile_liked_tracks_v1';
  const AUDIO_VOLUME_STORAGE_KEY = 'profile_audio_volume_v1';
  const AUDIO_MUTED_STORAGE_KEY = 'profile_audio_muted_v1';
  const AUDIO_SOURCE_STORAGE_KEY = 'profile_audio_source_v1';
  const AUDIO_DEFAULT_VOLUME = 0.85;
  const ALLOWED_AUDIO_SOURCES = new Set(['audius', 'itunes', 'radio']);
  const AUDIUS_BASE = 'https://api.audius.co/v1';
  const AUDIUS_APP_NAME = 'profile_hub';
  const DEFAULT_THEME_ID = 'pastel-aura';
  const ALLOWED_THEME_IDS = new Set([
    'pastel-aura',
    'midnight-velvet',
    'matcha-cream',
    'rose-quartz',
  ]);
  const MAX_BANNER_WIDTH = 1200;
  const BANNER_JPEG_QUALITY = 0.82;
  const MAX_NOTEBOOK_WIDTH = 900;
  const NOTEBOOK_JPEG_QUALITY = 0.80;
  const MAX_MOMENTS_WIDTH = 1000;
  const MOMENTS_JPEG_QUALITY = 0.80;
  const AVATAR_SIZE = 400;
  const AVATAR_JPEG_QUALITY = 0.82;
  const MAX_CAPTION_LENGTH = 60;
  const MAX_NOTE_LABEL_LENGTH = 32;
  const MAX_NOTE_TEXT_LENGTH = 220;
  const DEFAULT_PAGE1_NOTE_LABEL = 'VOL. 01 • KEEPSAKES';
  const DEFAULT_PAGE1_NOTE_TEXT = 'cozy moments &\nsnapshots';
  const MAX_MOMENT_CAPTION_LENGTH = 40;
  const MAX_DISPLAY_NAME = 40;
  const MAX_HANDLE = 30;
  const MAX_WELCOME_BADGE = 40;
  const MAX_NOTE_HEADING = 32;
  const MAX_NOTE_SUBTITLE = 60;
  const MAX_NOTE_BIO = 140;
  const MAX_TAGS_COUNT = 5;
  const MAX_TAG_LENGTH = 20;
  const MAX_SOCIAL_LABEL = 24;
  const MAX_SOCIAL_HANDLE = 40;
  const MAX_SOCIAL_URL = 200;
  const ALLOWED_PLATFORMS = new Set([
    'instagram', 'tiktok', 'facebook', 'x', 'youtube', 'pinterest',
    'spotify', 'github', 'linkedin', 'threads', 'discord', 'twitch',
    'telegram', 'google_reviews', 'website',
  ]);
  const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
  ]);
  const ALLOWED_SOURCES = new Set(['default', 'local', 'remote']);

  const DEFAULT_NOTEBOOK_PAGES = [
    {
      id: 'default-selfie',
      imageUrl: 'assets/images/selfie.jpg',
      caption: 'Selfie — GRWM look',
      noteLabel: DEFAULT_PAGE1_NOTE_LABEL,
      noteText: DEFAULT_PAGE1_NOTE_TEXT,
      sticker: 'you so pretty cute! ✨',
      source: 'default',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'default-cafe',
      imageUrl: 'assets/images/moments/moment-1.jpg',
      caption: 'Cozy cafe catch-ups',
      noteLabel: '',
      noteText: '',
      source: 'default',
      createdAt: '2026-01-02T00:00:00.000Z',
    },
    {
      id: 'default-vinyl',
      imageUrl: 'assets/images/moments/moment-3.jpg',
      caption: 'Late-night vinyl & notes',
      noteLabel: '',
      noteText: '',
      source: 'default',
      createdAt: '2026-01-03T00:00:00.000Z',
    },
  ];

  const cloneDefaultPages = () => DEFAULT_NOTEBOOK_PAGES.map((item) => ({ ...item }));

  /**
   * Returns a clean default banner record matching the future DB schema.
   * @returns {{ url: string | null, source: 'default' | 'local' | 'remote', updatedAt: string | null }}
   */
  const createDefaultRecord = () => ({
    url: null,
    source: 'default',
    updatedAt: null,
  });

  const isValidStoredUrl = (url, allowRelativeAssets = false) => {
    if (typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (!trimmed) return false;
    return (
      trimmed.startsWith('data:image/') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('http://') ||
      trimmed.startsWith('/') ||
      (allowRelativeAssets && trimmed.startsWith('assets/'))
    );
  };

  const normalizeRecord = (raw) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (!ALLOWED_SOURCES.has(raw.source)) return null;

    if (raw.source === 'default') {
      return createDefaultRecord();
    }

    if (!isValidStoredUrl(raw.url)) return null;

    return {
      url: raw.url,
      source: raw.source,
      updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt.trim()
        ? raw.updatedAt
        : null,
    };
  };

  const clearCorruptedStorage = () => {
    try {
      window.localStorage.removeItem(BANNER_STORAGE_KEY);
    } catch {
      // Ignore storage access errors in restricted modes
    }
  };

  const validateImageFile = (file) => {
    if (!(file instanceof File) && !(file instanceof Blob)) {
      throw new Error('Please choose a valid image file.');
    }
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      throw new Error('Please select a JPG, PNG, or WebP image.');
    }
  };

  /**
   * Decodes, resizes, and JPEG-compresses an uploaded image file
   * using an offscreen <canvas> so data URLs stay well inside ~5 MB localStorage quotas.
   */
  const compressImageFile = (file, maxWidth = MAX_BANNER_WIDTH, quality = BANNER_JPEG_QUALITY) =>
    new Promise((resolve, reject) => {
      if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
        reject(new Error('Image processing is unavailable in this browser.'));
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const img = new Image();

      const cleanup = () => {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // Ignore revoke failure
        }
      };

      img.onload = () => {
        try {
          const naturalWidth = img.naturalWidth || img.width;
          const naturalHeight = img.naturalHeight || img.height;
          if (!naturalWidth || !naturalHeight) {
            cleanup();
            reject(new Error('Could not read image dimensions.'));
            return;
          }

          const scale = naturalWidth > maxWidth
            ? maxWidth / naturalWidth
            : 1;
          const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
          const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetWidth;
          canvas.height = targetHeight;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            cleanup();
            reject(new Error('Could not initialize canvas image processor.'));
            return;
          }

          // Fill soft white backdrop before JPEG encode so transparent PNG/WebP edges stay clean.
          ctx.fillStyle = '#FAF8F5';
          ctx.fillRect(0, 0, targetWidth, targetHeight);
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          cleanup();
          resolve(dataUrl);
        } catch {
          cleanup();
          reject(new Error('Failed to process the selected image.'));
        }
      };

      img.onerror = () => {
        cleanup();
        reject(new Error('Could not decode that image file. Please try another photo.'));
      };

      img.src = objectUrl;
    });

  /**
   * Center-crops and resizes an uploaded image into a square JPEG data URL
   * (400x400, quality 0.82) for profile avatars.
   */
  const cropSquareImageFile = (file, size = AVATAR_SIZE, quality = AVATAR_JPEG_QUALITY) =>
    new Promise((resolve, reject) => {
      if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
        reject(new Error('Image processing is unavailable in this browser.'));
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const img = new Image();

      const cleanup = () => {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // Ignore revoke failure
        }
      };

      img.onload = () => {
        try {
          const nw = img.naturalWidth || img.width;
          const nh = img.naturalHeight || img.height;
          if (!nw || !nh) {
            cleanup();
            reject(new Error('Could not read image dimensions.'));
            return;
          }

          const side = Math.min(nw, nh);
          const sx = Math.max(0, (nw - side) / 2);
          const sy = Math.max(0, (nh - side) / 2);

          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            cleanup();
            reject(new Error('Could not initialize canvas image processor.'));
            return;
          }

          ctx.fillStyle = '#FAF8F5';
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          cleanup();
          resolve(dataUrl);
        } catch {
          cleanup();
          reject(new Error('Failed to crop the selected avatar image.'));
        }
      };

      img.onerror = () => {
        cleanup();
        reject(new Error('Could not decode that image file. Please try another photo.'));
      };

      img.src = objectUrl;
    });

  /**
   * Normalizes and strictly validates social link URLs.
   * Allows ONLY https:, http:, or mailto: schemes; blocks javascript:, data:, vbscript:.
   */
  const normalizeAndValidateSocialUrl = (rawInput) => {
    const trimmed = typeof rawInput === 'string' ? rawInput.trim().slice(0, MAX_SOCIAL_URL) : '';
    if (!trimmed) {
      throw new Error('Please enter a valid https://, http://, or mailto: link');
    }

    const lower = trimmed.toLowerCase();
    if (
      lower.startsWith('javascript:') ||
      lower.startsWith('data:') ||
      lower.startsWith('vbscript:') ||
      lower.startsWith('file:')
    ) {
      throw new Error('Please enter a valid https://, http://, or mailto: link');
    }

    let candidate = trimmed;
    const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(candidate);
    if (!hasScheme) {
      if (/^[^\s]+\.[^\s]+/.test(candidate)) {
        candidate = `https://${candidate}`;
      } else {
        throw new Error('Please enter a valid https://, http://, or mailto: link');
      }
    }

    let parsed;
    try {
      parsed = new URL(candidate);
    } catch {
      throw new Error('Please enter a valid https://, http://, or mailto: link');
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:' && parsed.protocol !== 'mailto:') {
      throw new Error('Please enter a valid https://, http://, or mailto: link');
    }

    if (parsed.protocol === 'mailto:') {
      return candidate;
    }

    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      throw new Error('Please enter a valid https://, http://, or mailto: link');
    }

    return parsed.href;
  };

  /**
   * Database-ready storage adapter for the Hero Banner.
   * All persistence is encapsulated behind async methods so migrating from
   * localStorage to Supabase/Firebase/S3 requires editing only this file.
   */
  const BannerStore = {
    /**
     * Reads the active banner record safely.
     * @returns {Promise<{ url: string | null, source: 'default' | 'local' | 'remote', updatedAt: string | null }>}
     */
    async get() {
      let raw = null;
      try {
        raw = window.localStorage.getItem(BANNER_STORAGE_KEY);
      } catch {
        return createDefaultRecord();
      }

      if (!raw) {
        return createDefaultRecord();
      }

      try {
        const parsed = JSON.parse(raw);
        const normalized = normalizeRecord(parsed);
        if (!normalized) {
          clearCorruptedStorage();
          return createDefaultRecord();
        }
        return normalized;
      } catch {
        clearCorruptedStorage();
        return createDefaultRecord();
      }
    },

    /**
     * Validates, resizes, and saves a user-selected banner image.
     * @param {File} file
     * @returns {Promise<{ record: { url: string, source: 'local' | 'remote', updatedAt: string }, persisted: boolean, warning?: string }>}
     */
    async save(file) {
      if (!file || !ALLOWED_MIME_TYPES.has(file.type)) {
        throw new Error('Unsupported file type. Please choose a JPG, PNG, or WebP image.');
      }

      const dataUrl = await compressImageFile(file, MAX_BANNER_WIDTH, BANNER_JPEG_QUALITY);
      const record = {
        url: dataUrl,
        source: 'local',
        updatedAt: new Date().toISOString(),
      };

      /*
       * TODO (Future Database Migration):
       * 1. Upload original/resized image Blob (canvas.toBlob) to object storage (e.g., Supabase Storage / S3):
       *      const { data, error } = await supabase.storage.from('banners').upload(path, blob, { upsert: true });
       * 2. Resolve the public HTTPS CDN URL:
       *      const { data: { publicUrl } } = supabase.storage.from('banners').getPublicUrl(data.path);
       * 3. Upsert `profiles.banner_url` and `updated_at` in PostgreSQL:
       *      await supabase.from('profiles').upsert({ id: profileId, banner_url: publicUrl, updated_at: record.updatedAt });
       * 4. Return `{ record: { url: publicUrl, source: 'remote', updatedAt: record.updatedAt }, persisted: true }`.
       */

      try {
        window.localStorage.setItem(BANNER_STORAGE_KEY, JSON.stringify(record));
        return {
          record,
          persisted: true,
        };
      } catch {
        return {
          record,
          persisted: false,
          warning: 'Banner previewing for this session only (browser storage quota exceeded).',
        };
      }
    },

    /**
     * Removes any custom banner override and returns the default record.
     * @returns {Promise<{ url: string | null, source: 'default', updatedAt: string | null }>}
     */
    async remove() {
      try {
        window.localStorage.removeItem(BANNER_STORAGE_KEY);
      } catch {
        // Ignore storage removal errors
      }
      return createDefaultRecord();
    },
  };

  const sanitizeNoteLabel = (val) => (
    typeof val === 'string' ? val.trim().slice(0, MAX_NOTE_LABEL_LENGTH) : ''
  );

  const sanitizeNoteText = (val) => (
    typeof val === 'string' ? val.replace(/\r\n/g, '\n').trim().slice(0, MAX_NOTE_TEXT_LENGTH) : ''
  );

  const normalizeNotebookPage = (raw, index = 0) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (typeof raw.id !== 'string' || !raw.id.trim()) return null;
    if (!ALLOWED_SOURCES.has(raw.source)) return null;
    if (!isValidStoredUrl(raw.imageUrl, raw.source === 'default')) return null;

    const caption = typeof raw.caption === 'string'
      ? raw.caption.trim().slice(0, MAX_CAPTION_LENGTH)
      : '';
    // Only backfill Page 1 defaults when properties were never saved; preserve user-cleared '' strings!
    const noteLabel = typeof raw.noteLabel === 'string'
      ? sanitizeNoteLabel(raw.noteLabel)
      : (index === 0 ? DEFAULT_PAGE1_NOTE_LABEL : '');
    const noteText = typeof raw.noteText === 'string'
      ? sanitizeNoteText(raw.noteText)
      : (index === 0 ? DEFAULT_PAGE1_NOTE_TEXT : '');

    const page = {
      id: raw.id.trim(),
      imageUrl: raw.imageUrl.trim(),
      caption: caption || 'Memory snapshot',
      noteLabel,
      noteText,
      source: raw.source,
      createdAt: typeof raw.createdAt === 'string' && raw.createdAt.trim()
        ? raw.createdAt
        : new Date().toISOString(),
    };

    if (typeof raw.updatedAt === 'string' && raw.updatedAt.trim()) {
      page.updatedAt = raw.updatedAt;
    }

    if (typeof raw.sticker === 'string' && raw.sticker.trim()) {
      page.sticker = raw.sticker.trim();
    }

    return page;
  };

  const readNotebookPagesSync = () => {
    let raw = null;
    try {
      raw = window.localStorage.getItem(NOTEBOOK_STORAGE_KEY);
    } catch {
      return cloneDefaultPages();
    }

    if (!raw) {
      return cloneDefaultPages();
    }

    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        window.localStorage.removeItem(NOTEBOOK_STORAGE_KEY);
        return cloneDefaultPages();
      }
      const normalized = parsed.map((item, idx) => normalizeNotebookPage(item, idx)).filter(Boolean);
      if (normalized.length === 0 || normalized.length !== parsed.length) {
        window.localStorage.removeItem(NOTEBOOK_STORAGE_KEY);
        return cloneDefaultPages();
      }
      return normalized;
    } catch {
      try {
        window.localStorage.removeItem(NOTEBOOK_STORAGE_KEY);
      } catch {
        // Ignore storage cleanup errors
      }
      return cloneDefaultPages();
    }
  };

  const writeNotebookPagesSync = (pages) => {
    try {
      window.localStorage.setItem(NOTEBOOK_STORAGE_KEY, JSON.stringify(pages));
      return true;
    } catch {
      return false;
    }
  };

  /**
   * Database-ready async storage adapter for the 3D Memory Notebook.
   * All page reads and writes go through this adapter so switching to a
   * remote database + object storage requires editing only this file.
   */
  const NotebookStore = {
    async getPages() {
      return readNotebookPagesSync();
    },

    async addPage(file, caption = '', noteOptions = {}) {
      if (!file || !ALLOWED_MIME_TYPES.has(file.type)) {
        throw new Error('Unsupported file type. Please choose a JPG, PNG, or WebP image.');
      }

      const dataUrl = await compressImageFile(file, MAX_NOTEBOOK_WIDTH, NOTEBOOK_JPEG_QUALITY);
      const cleanCaption = typeof caption === 'string'
        ? caption.trim().slice(0, MAX_CAPTION_LENGTH)
        : '';
      const cleanNoteLabel = sanitizeNoteLabel(noteOptions?.noteLabel);
      const cleanNoteText = sanitizeNoteText(noteOptions?.noteText);

      const page = {
        id: `page-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        imageUrl: dataUrl,
        caption: cleanCaption || 'Memory snapshot',
        noteLabel: cleanNoteLabel,
        noteText: cleanNoteText,
        source: 'local',
        createdAt: new Date().toISOString(),
      };

      /*
       * TODO (Future Database Migration):
       * 1. Upload resized image Blob to object storage (e.g., Supabase Storage / Firebase Storage):
       *      const { data, error } = await supabase.storage.from('notebook').upload(path, blob, { upsert: false });
       * 2. Resolve the public HTTPS CDN URL:
       *      const { data: { publicUrl } } = supabase.storage.from('notebook').getPublicUrl(data.path);
       * 3. Insert row into `notebook_pages` table (`profile_id`, `image_url`, `caption`, `note_label`, `note_text`, `source: 'remote'`, `created_at`):
       *      const { data: row } = await supabase.from('notebook_pages').insert({ ... }).select().single();
       * 4. Return `{ page: row, persisted: true }`.
       */

      const currentPages = readNotebookPagesSync();
      const updatedPages = [...currentPages, page];
      const persisted = writeNotebookPagesSync(updatedPages);

      if (persisted) {
        return { page, pages: updatedPages, persisted: true };
      }

      return {
        page,
        pages: updatedPages,
        persisted: false,
        warning: 'Photo previewing for this session only (browser storage quota exceeded).',
      };
    },

    async updatePageNote(pageId, { noteLabel = '', noteText = '' } = {}) {
      if (typeof pageId !== 'string' || !pageId.trim()) return null;
      const currentPages = readNotebookPagesSync();
      const idx = currentPages.findIndex((item) => item.id === pageId);
      if (idx === -1) return null;

      /*
       * TODO (Future Database Migration):
       * Update `note_label`, `note_text`, and `updated_at` on `notebook_pages`:
       *   await supabase.from('notebook_pages').update({
       *     note_label: cleanLabel,
       *     note_text: cleanText,
       *     updated_at: updatedAt,
       *   }).eq('id', pageId);
       */
      const updatedPage = {
        ...currentPages[idx],
        noteLabel: sanitizeNoteLabel(noteLabel),
        noteText: sanitizeNoteText(noteText),
        updatedAt: new Date().toISOString(),
      };
      const updatedPages = [...currentPages];
      updatedPages[idx] = updatedPage;
      writeNotebookPagesSync(updatedPages);
      return updatedPage;
    },

    async deletePage(id) {
      const currentPages = readNotebookPagesSync();
      const updatedPages = currentPages.filter((item) => item.id !== id || item.source === 'default');
      writeNotebookPagesSync(updatedPages);
      return updatedPages;
    },

    async resetDefaults() {
      const defaults = cloneDefaultPages();
      writeNotebookPagesSync(defaults);
      return defaults;
    },
  };

  const ThemeStore = {
    async get() {
      try {
        const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (!raw) {
          return { themeId: DEFAULT_THEME_ID, updatedAt: null };
        }
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.themeId === 'string' && ALLOWED_THEME_IDS.has(parsed.themeId)) {
          return {
            themeId: parsed.themeId,
            updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
          };
        }
      } catch {
        // Ignore corrupted JSON or restricted storage; fall back cleanly to default theme
      }
      return { themeId: DEFAULT_THEME_ID, updatedAt: null };
    },

    async save(themeId) {
      if (typeof themeId !== 'string' || !ALLOWED_THEME_IDS.has(themeId)) {
        throw new Error('Unknown theme selection.');
      }

      const record = {
        themeId,
        updatedAt: new Date().toISOString(),
      };

      /*
       * TODO (Future Database Migration):
       * Upsert the owner's active theme on the `profiles` table (`profiles.theme_id`):
       *   await supabase.from('profiles').upsert({ id: profileId, theme_id: themeId, updated_at: record.updatedAt });
       * Note: Visitors can still preview/store their chosen theme locally in `profile_theme_v1`
       * while authenticated owners persist the canonical `profiles.theme_id` default.
       */
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(record));
        return { ...record, persisted: true };
      } catch {
        return { ...record, persisted: false };
      }
    },
  };

  /* ========================================================================
     Favorite Moments Adapter (window.MomentsStore)
     ======================================================================== */
  let defaultMomentsSeed = [];

  const normalizeMomentRecord = (item, index = 0) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    if (!isValidStoredUrl(item.imageUrl, true)) return null;

    const cleanCaption = typeof item.caption === 'string'
      ? item.caption.trim().slice(0, MAX_MOMENT_CAPTION_LENGTH)
      : '';
    if (!cleanCaption) return null;

    const cleanReaction = typeof item.reaction === 'string' && item.reaction.trim()
      ? item.reaction.trim().slice(0, 8)
      : '❤️';

    const source = ALLOWED_SOURCES.has(item.source) ? item.source : 'default';
    const updatedAt = typeof item.updatedAt === 'string' && item.updatedAt.trim()
      ? item.updatedAt.trim()
      : '';
    // Keep createdAt empty for built-in default samples (never fabricate fake dates);
    // for legacy custom moments missing createdAt, fall back cleanly to updatedAt.
    let createdAt = '';
    if (typeof item.createdAt === 'string' && item.createdAt.trim()) {
      createdAt = item.createdAt.trim();
    } else if (source !== 'default' && updatedAt) {
      createdAt = updatedAt;
    }

    return {
      id: typeof item.id === 'string' && item.id.trim()
        ? item.id.trim()
        : `moment-${index + 1}`,
      imageUrl: item.imageUrl.trim(),
      caption: cleanCaption,
      reaction: cleanReaction,
      source,
      createdAt,
      updatedAt: updatedAt || (source !== 'default' ? new Date().toISOString() : ''),
    };
  };

  const cloneSeedMoments = (fallbackDefaults) => {
    const source = Array.isArray(fallbackDefaults) && fallbackDefaults.length > 0
      ? fallbackDefaults
      : defaultMomentsSeed;
    return source
      .map((item, idx) => normalizeMomentRecord(item, idx))
      .filter(Boolean)
      .map((item) => ({ ...item }));
  };

  const readMomentsSync = (fallbackDefaults) => {
    try {
      const raw = window.localStorage.getItem(MOMENTS_STORAGE_KEY);
      if (raw === null) {
        return cloneSeedMoments(fallbackDefaults);
      }

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return cloneSeedMoments(fallbackDefaults);
      }

      // Preserve explicit empty gallery when user deleted all moments
      if (parsed.length === 0) {
        return [];
      }

      const normalized = parsed.map((item, idx) => normalizeMomentRecord(item, idx));
      if (normalized.some((item) => item === null)) {
        return cloneSeedMoments(fallbackDefaults);
      }

      return normalized;
    } catch {
      return cloneSeedMoments(fallbackDefaults);
    }
  };

  const writeMomentsSync = (moments) => {
    try {
      window.localStorage.setItem(MOMENTS_STORAGE_KEY, JSON.stringify(moments));
      return true;
    } catch {
      return false;
    }
  };

  const createMomentId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  };

  const MomentsStore = {
    initDefaults(seedArray) {
      defaultMomentsSeed = cloneSeedMoments(seedArray);
      return cloneSeedMoments();
    },

    async getAll(fallbackDefaults) {
      return readMomentsSync(fallbackDefaults);
    },

    async add({ file, caption, reaction }) {
      validateImageFile(file);
      const dataUrl = await compressImageFile(file, MAX_MOMENTS_WIDTH, MOMENTS_JPEG_QUALITY);
      const cleanCaption = typeof caption === 'string'
        ? caption.trim().slice(0, MAX_MOMENT_CAPTION_LENGTH)
        : '';
      const cleanReaction = typeof reaction === 'string' && reaction.trim()
        ? reaction.trim().slice(0, 8)
        : '❤️';

      const nowIso = new Date().toISOString();
      const moment = {
        id: createMomentId(),
        imageUrl: dataUrl,
        caption: cleanCaption || 'Memory moment',
        reaction: cleanReaction,
        source: 'local',
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      /*
       * TODO (Future Database Migration):
       * 1. Upload resized Blob to object storage (e.g., Supabase Storage `moments` bucket):
       *      const { data } = await supabase.storage.from('moments').upload(path, blob);
       * 2. Resolve the public HTTPS CDN URL (`getPublicUrl(data.path)`).
       * 3. Insert row into `moments` table (`id`, `profile_id`, `image_url`, `caption`, `reaction`, `sort_order`, `created_at timestamptz default now()`, `updated_at`):
       *      await supabase.from('moments').insert({ ... });
       */
      const current = readMomentsSync();
      const updated = [...current, moment];
      const persisted = writeMomentsSync(updated);

      if (persisted) {
        return { moment, moments: updated, persisted: true };
      }

      return {
        moment,
        moments: updated,
        persisted: false,
        warning: 'Moment added for this session only (browser storage quota exceeded).',
      };
    },

    async update(id, { file, caption, reaction }) {
      const current = readMomentsSync();
      const idx = current.findIndex((item) => item.id === id);
      if (idx === -1) {
        throw new Error('Moment could not be found.');
      }

      const existing = current[idx];
      let nextImageUrl = existing.imageUrl;
      let nextSource = existing.source;

      if (file) {
        validateImageFile(file);
        nextImageUrl = await compressImageFile(file, MAX_MOMENTS_WIDTH, MOMENTS_JPEG_QUALITY);
        nextSource = 'local';
      }

      const cleanCaption = typeof caption === 'string'
        ? caption.trim().slice(0, MAX_MOMENT_CAPTION_LENGTH)
        : '';
      const cleanReaction = typeof reaction === 'string' && reaction.trim()
        ? reaction.trim().slice(0, 8)
        : existing.reaction;

      const nowIso = new Date().toISOString();
      // Preserve original createdAt when editing/updating; backfill legacy custom entries safely
      const preservedCreatedAt = (typeof existing.createdAt === 'string' && existing.createdAt.trim())
        ? existing.createdAt.trim()
        : (existing.source !== 'default'
          ? (existing.updatedAt || nowIso)
          : (file ? nowIso : ''));

      const updatedMoment = {
        ...existing,
        imageUrl: nextImageUrl,
        caption: cleanCaption || existing.caption,
        reaction: cleanReaction,
        source: nextSource,
        createdAt: preservedCreatedAt,
        updatedAt: nowIso,
      };

      /*
       * TODO (Future Database Migration):
       * If a new file is present, upload to Storage bucket and resolve public HTTPS URL;
       * then update the matching row in `moments` table by `id` (`caption`, `reaction`, `image_url`, `updated_at`).
       */
      const updated = current.map((item) => (item.id === id ? updatedMoment : item));
      const persisted = writeMomentsSync(updated);

      if (persisted) {
        return { moment: updatedMoment, moments: updated, persisted: true };
      }

      return {
        moment: updatedMoment,
        moments: updated,
        persisted: false,
        warning: 'Moment changes active for this session only (browser storage quota exceeded).',
      };
    },

    async remove(id) {
      /*
       * TODO (Future Database Migration):
       * Delete row from `moments` table by `id` (and remove orphaned object from Storage bucket if `source === 'remote'`).
       */
      const current = readMomentsSync();
      const updated = current.filter((item) => item.id !== id);
      const persisted = writeMomentsSync(updated);
      return { moments: updated, persisted };
    },

    async resetDefaults(fallbackDefaults) {
      try {
        window.localStorage.removeItem(MOMENTS_STORAGE_KEY);
      } catch {
        // Ignore restricted storage errors
      }
      return cloneSeedMoments(fallbackDefaults);
    },
  };

  /* ========================================================================
     Profile Identity & Flow's Note Adapter (window.ProfileStore)
     ======================================================================== */
  const LEGACY_DEFAULT_NAMES = new Set([
    'aeri / augustflow',
    'aeri/augustflow',
    'aeri / august flow',
  ]);
  const LEGACY_DEFAULT_HANDLES = new Set(['@augustflow', 'augustflow']);

  let defaultProfileSeed = {
    displayName: 'M&N Card',
    handle: '@mncard',
    welcomeBadge: '✨ Welcome to my corner',
    noteHeading: "Flow's note",
    noteSubtitle: 'welcome to my digital tambayan.',
    noteBio: 'cozy playlists, late-night games, and daily snaps.',
    tags: ['#music', '#stargirl', '#cozy vibes'],
    avatarUrl: 'assets/images/profile.jpg',
    avatarSource: 'default',
    updatedAt: null,
  };

  const normalizeHandle = (raw, fallback = '@mncard') => {
    if (typeof raw !== 'string') return fallback;
    const cleaned = raw.trim().replace(/^@+/, '').replace(/\s+/g, '').slice(0, MAX_HANDLE - 1);
    return cleaned ? `@${cleaned}` : fallback;
  };

  const normalizeTags = (raw, fallback = []) => {
    const arr = Array.isArray(raw)
      ? raw
      : typeof raw === 'string'
        ? raw.split(',')
        : null;
    if (!arr) return [...fallback];

    const seen = new Set();
    const out = [];
    for (const item of arr) {
      if (typeof item !== 'string') continue;
      const body = item.trim().replace(/^#+/, '').slice(0, MAX_TAG_LENGTH - 1);
      if (!body) continue;
      const key = body.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(`#${body}`);
      if (out.length >= MAX_TAGS_COUNT) break;
    }
    return out;
  };

  const normalizeProfileRecord = (raw, fallback = defaultProfileSeed) => {
    const base = { ...defaultProfileSeed, ...(fallback || {}) };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { ...base, tags: [...(base.tags || [])] };
    }

    const displayName = typeof raw.displayName === 'string' && raw.displayName.trim()
      ? raw.displayName.trim().slice(0, MAX_DISPLAY_NAME)
      : base.displayName;
    const handle = typeof raw.handle === 'string' && raw.handle.trim()
      ? normalizeHandle(raw.handle, base.handle)
      : base.handle;
    const welcomeBadge = typeof raw.welcomeBadge === 'string'
      ? raw.welcomeBadge.trim().slice(0, MAX_WELCOME_BADGE)
      : base.welcomeBadge;
    const noteHeading = typeof raw.noteHeading === 'string' && raw.noteHeading.trim()
      ? raw.noteHeading.trim().slice(0, MAX_NOTE_HEADING)
      : base.noteHeading;
    const noteSubtitle = typeof raw.noteSubtitle === 'string'
      ? raw.noteSubtitle.trim().slice(0, MAX_NOTE_SUBTITLE)
      : base.noteSubtitle;
    const noteBio = typeof raw.noteBio === 'string'
      ? raw.noteBio.trim().slice(0, MAX_NOTE_BIO)
      : base.noteBio;
    const tags = Array.isArray(raw.tags)
      ? normalizeTags(raw.tags, base.tags)
      : [...(base.tags || [])];

    const avatarSource = ALLOWED_SOURCES.has(raw.avatarSource)
      ? raw.avatarSource
      : base.avatarSource;
    let avatarUrl = base.avatarUrl;
    if (avatarSource === 'default') {
      avatarUrl = base.avatarUrl;
    } else if (isValidStoredUrl(raw.avatarUrl, true)) {
      avatarUrl = raw.avatarUrl.trim();
    } else {
      avatarUrl = base.avatarUrl;
    }

    return {
      displayName,
      handle,
      welcomeBadge,
      noteHeading,
      noteSubtitle,
      noteBio,
      tags,
      avatarUrl,
      avatarSource: avatarUrl === base.avatarUrl && avatarSource === 'default' ? 'default' : avatarSource,
      updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt.trim() ? raw.updatedAt : null,
    };
  };

  const readProfileSync = (fallbackDefaults) => {
    const base = normalizeProfileRecord(fallbackDefaults || defaultProfileSeed, defaultProfileSeed);
    try {
      const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      let migrated = false;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const rawName = typeof parsed.displayName === 'string' ? parsed.displayName.trim().toLowerCase() : '';
        if (LEGACY_DEFAULT_NAMES.has(rawName)) {
          parsed.displayName = 'M&N Card';
          migrated = true;
        }
        const rawHandle = typeof parsed.handle === 'string' ? parsed.handle.trim().toLowerCase() : '';
        if (LEGACY_DEFAULT_HANDLES.has(rawHandle)) {
          parsed.handle = '@mncard';
          migrated = true;
        }
      }
      const normalized = normalizeProfileRecord(parsed, base);
      if (migrated) {
        writeProfileSync(normalized);
      }
      return normalized;
    } catch {
      return base;
    }
  };

  const writeProfileSync = (record) => {
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(record));
      return true;
    } catch {
      return false;
    }
  };

  const ProfileStore = {
    initDefaults(seed) {
      defaultProfileSeed = normalizeProfileRecord(seed, defaultProfileSeed);
      return { ...defaultProfileSeed, tags: [...defaultProfileSeed.tags] };
    },

    async get(fallbackDefaults) {
      return readProfileSync(fallbackDefaults);
    },

    async save(updates = {}, avatarFile = null) {
      const current = readProfileSync();
      let nextAvatarUrl = current.avatarUrl;
      let nextAvatarSource = current.avatarSource;

      if (avatarFile) {
        validateImageFile(avatarFile);
        nextAvatarUrl = await cropSquareImageFile(avatarFile, AVATAR_SIZE, AVATAR_JPEG_QUALITY);
        nextAvatarSource = 'local';
      } else if (updates.avatarSource === 'default') {
        nextAvatarUrl = defaultProfileSeed.avatarUrl;
        nextAvatarSource = 'default';
      }

      const nextRecord = normalizeProfileRecord(
        {
          ...current,
          displayName: typeof updates.displayName === 'string' ? updates.displayName : current.displayName,
          handle: typeof updates.handle === 'string' ? updates.handle : current.handle,
          welcomeBadge: typeof updates.welcomeBadge === 'string' ? updates.welcomeBadge : current.welcomeBadge,
          noteHeading: typeof updates.noteHeading === 'string' ? updates.noteHeading : current.noteHeading,
          noteSubtitle: typeof updates.noteSubtitle === 'string' ? updates.noteSubtitle : current.noteSubtitle,
          noteBio: typeof updates.noteBio === 'string' ? updates.noteBio : current.noteBio,
          tags: updates.tags !== undefined ? normalizeTags(updates.tags, []) : current.tags,
          avatarUrl: nextAvatarUrl,
          avatarSource: nextAvatarSource,
          updatedAt: new Date().toISOString(),
        },
        defaultProfileSeed
      );

      /*
       * TODO (Future Database Migration):
       * 1. If avatarFile is provided, upload the 400x400 Blob to Storage bucket (e.g., `avatars`).
       * 2. Resolve public HTTPS CDN URL (`getPublicUrl(data.path)`).
       * 3. Upsert `profiles` row (`display_name`, `handle`, `welcome_badge`, `note_heading`,
       *    `note_subtitle`, `note_bio`, `note_tags`, `avatar_url`, `updated_at`).
       */
      const persisted = writeProfileSync(nextRecord);
      if (persisted) {
        return { record: nextRecord, persisted: true };
      }

      return {
        record: nextRecord,
        persisted: false,
        warning: 'Profile changes active for this session only (browser storage quota exceeded).',
      };
    },

    async resetAvatar(fallbackAvatarUrl) {
      const current = readProfileSync();
      const targetUrl = typeof fallbackAvatarUrl === 'string' && fallbackAvatarUrl.trim()
        ? fallbackAvatarUrl.trim()
        : defaultProfileSeed.avatarUrl;
      const updated = {
        ...current,
        avatarUrl: targetUrl || null,
        avatarSource: 'default',
        updatedAt: new Date().toISOString(),
      };
      const persisted = writeProfileSync(updated);
      return { record: updated, persisted };
    },

    async resetDefaults(fallbackDefaults) {
      try {
        window.localStorage.removeItem(PROFILE_STORAGE_KEY);
      } catch {
        // Ignore restricted storage errors
      }
      return normalizeProfileRecord(fallbackDefaults || defaultProfileSeed, defaultProfileSeed);
    },
  };

  /* ========================================================================
     Socials & Links Adapter (window.SocialsStore)
     ======================================================================== */
  let defaultSocialsSeed = [];

  const normalizeSocialRecord = (item, index = 0) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    const platform = typeof item.platform === 'string' && ALLOWED_PLATFORMS.has(item.platform.toLowerCase())
      ? item.platform.toLowerCase()
      : 'website';
    const label = typeof item.label === 'string' ? item.label.trim().slice(0, MAX_SOCIAL_LABEL) : '';
    const handle = typeof item.handle === 'string' ? item.handle.trim().slice(0, MAX_SOCIAL_HANDLE) : '';
    if (!label) return null;

    let safeUrl;
    try {
      safeUrl = normalizeAndValidateSocialUrl(item.url);
    } catch {
      return null;
    }

    return {
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `social-${index + 1}`,
      platform,
      label,
      handle,
      url: safeUrl,
      sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : index,
      updatedAt: typeof item.updatedAt === 'string' && item.updatedAt.trim()
        ? item.updatedAt
        : new Date().toISOString(),
    };
  };

  const sortAndNormalizeOrder = (list) =>
    [...list]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item, idx) => ({ ...item, sortOrder: idx }));

  const cloneSeedSocials = (fallbackDefaults) => {
    const src = Array.isArray(fallbackDefaults) && fallbackDefaults.length > 0
      ? fallbackDefaults
      : defaultSocialsSeed;
    return sortAndNormalizeOrder(
      src.map((item, idx) => normalizeSocialRecord(item, idx)).filter(Boolean)
    );
  };

  const LEGACY_SOCIAL_HANDLES = new Set([
    '@delmiesun',
    'delmiesun',
    '@anlusher',
    'anlusher',
    '@tiktok',
    '@twitter/x',
    '@spotify.com',
    '@github.com',
  ]);

  const readSocialsSync = (fallbackDefaults) => {
    try {
      const raw = window.localStorage.getItem(SOCIALS_STORAGE_KEY);
      if (raw === null) return cloneSeedSocials(fallbackDefaults);
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return cloneSeedSocials(fallbackDefaults);
      if (parsed.length === 0) return [];
      const normalized = parsed.map((item, idx) => normalizeSocialRecord(item, idx));
      if (normalized.some((item) => item === null)) {
        return cloneSeedSocials(fallbackDefaults);
      }
      let migrated = false;
      const upgraded = normalized.map((item) => {
        const key = String(item.handle || '').trim().toLowerCase();
        if (LEGACY_SOCIAL_HANDLES.has(key)) {
          migrated = true;
          return { ...item, handle: 'M&N Card' };
        }
        return item;
      });
      const ordered = sortAndNormalizeOrder(upgraded);
      if (migrated) {
        writeSocialsSync(ordered);
      }
      return ordered;
    } catch {
      return cloneSeedSocials(fallbackDefaults);
    }
  };

  const writeSocialsSync = (items) => {
    try {
      window.localStorage.setItem(SOCIALS_STORAGE_KEY, JSON.stringify(items));
      return true;
    } catch {
      return false;
    }
  };

  const createSocialId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  };

  const SocialsStore = {
    initDefaults(seedArray) {
      defaultSocialsSeed = cloneSeedSocials(seedArray);
      return cloneSeedSocials();
    },

    validateUrl: normalizeAndValidateSocialUrl,

    async getAll(fallbackDefaults) {
      return readSocialsSync(fallbackDefaults);
    },

    async add({ platform, label, handle, url }) {
      const safeUrl = normalizeAndValidateSocialUrl(url);
      const cleanPlatform = typeof platform === 'string' && ALLOWED_PLATFORMS.has(platform.toLowerCase())
        ? platform.toLowerCase()
        : 'website';
      const cleanLabel = typeof label === 'string' ? label.trim().slice(0, MAX_SOCIAL_LABEL) : '';
      if (!cleanLabel) throw new Error('Please enter a label for this link.');
      const cleanHandle = typeof handle === 'string' ? handle.trim().slice(0, MAX_SOCIAL_HANDLE) : '';

      const current = readSocialsSync();
      const item = {
        id: createSocialId(),
        platform: cleanPlatform,
        label: cleanLabel,
        handle: cleanHandle,
        url: safeUrl,
        sortOrder: current.length,
        updatedAt: new Date().toISOString(),
      };

      /*
       * TODO (Future Database Migration):
       * Insert row into `socials` table scoped by `profile_id`
       * (`id`, `profile_id`, `platform`, `label`, `handle`, `url`, `sort_order`, `updated_at`).
       */
      const updated = sortAndNormalizeOrder([...current, item]);
      const persisted = writeSocialsSync(updated);
      return { item, items: updated, persisted };
    },

    async update(id, { platform, label, handle, url }) {
      const safeUrl = normalizeAndValidateSocialUrl(url);
      const cleanPlatform = typeof platform === 'string' && ALLOWED_PLATFORMS.has(platform.toLowerCase())
        ? platform.toLowerCase()
        : 'website';
      const cleanLabel = typeof label === 'string' ? label.trim().slice(0, MAX_SOCIAL_LABEL) : '';
      if (!cleanLabel) throw new Error('Please enter a label for this link.');
      const cleanHandle = typeof handle === 'string' ? handle.trim().slice(0, MAX_SOCIAL_HANDLE) : '';

      const current = readSocialsSync();
      const idx = current.findIndex((item) => item.id === id);
      if (idx === -1) throw new Error('Social link could not be found.');

      const updatedItem = {
        ...current[idx],
        platform: cleanPlatform,
        label: cleanLabel,
        handle: cleanHandle,
        url: safeUrl,
        updatedAt: new Date().toISOString(),
      };

      /*
       * TODO (Future Database Migration):
       * Update matching row in `socials` table by `id` (`platform`, `label`, `handle`, `url`, `updated_at`).
       */
      const updated = current.map((item) => (item.id === id ? updatedItem : item));
      const persisted = writeSocialsSync(updated);
      return { item: updatedItem, items: updated, persisted };
    },

    async remove(id) {
      /*
       * TODO (Future Database Migration):
       * Delete row from `socials` table by `id` and re-index `sort_order`.
       */
      const current = readSocialsSync();
      const updated = sortAndNormalizeOrder(current.filter((item) => item.id !== id));
      const persisted = writeSocialsSync(updated);
      return { items: updated, persisted };
    },

    async reorder(orderedIds) {
      const current = readSocialsSync();
      if (!Array.isArray(orderedIds)) return { items: current, persisted: false };
      const byId = new Map(current.map((item) => [item.id, item]));
      const next = [];
      orderedIds.forEach((id) => {
        const found = byId.get(id);
        if (found) {
          next.push(found);
          byId.delete(id);
        }
      });
      byId.forEach((remaining) => next.push(remaining));
      const normalized = next.map((item, idx) => ({
        ...item,
        sortOrder: idx,
        updatedAt: new Date().toISOString(),
      }));
      /*
       * TODO (Future Database Migration):
       * Batch upsert `sort_order` values on `socials` table scoped by `profile_id`.
       */
      const persisted = writeSocialsSync(normalized);
      return { items: normalized, persisted };
    },

    async resetDefaults(fallbackDefaults) {
      try {
        window.localStorage.removeItem(SOCIALS_STORAGE_KEY);
      } catch {
        // Ignore restricted storage errors
      }
      return cloneSeedSocials(fallbackDefaults);
    },
  };

  /* ========================================================================
     Multi-Source Audio Preferences Adapter (window.AudioStore)
     Supports Audius ("audius"), iTunes 30s ("itunes"), & Live Radio ("radio")
     ======================================================================== */
  const isHttpPage = () => {
    try {
      return window.location.protocol === 'http:';
    } catch {
      return false;
    }
  };

  const sanitizeAudioMediaUrl = (raw, { allowRelativeAssets = false } = {}) => {
    if (typeof raw !== 'string') return '';
    const cleaned = raw.trim().replace(/["'()\\\r\n]/g, '');
    if (!cleaned) return '';

    if (allowRelativeAssets && cleaned.startsWith('assets/')) {
      return cleaned;
    }

    try {
      const parsed = new URL(cleaned);
      const proto = parsed.protocol.toLowerCase();
      if (proto === 'https:') return parsed.href;
      if (proto === 'http:' && isHttpPage()) return parsed.href;
      return '';
    } catch {
      return '';
    }
  };

  const normalizeStoredTrack = (raw) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

    const rawSource = typeof raw.source === 'string' ? raw.source.toLowerCase() : 'audius';
    const source = ALLOWED_AUDIO_SOURCES.has(rawSource) ? rawSource : 'audius';

    let id = '';
    if (typeof raw.id === 'string' || typeof raw.id === 'number') {
      const str = String(raw.id).trim();
      if (str) {
        id = str.includes(':') ? str : `${source}:${str}`;
      }
    }
    if (!id) return null;

    const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 140) : '';
    if (!title) return null;

    const artist = typeof raw.artist === 'string' && raw.artist.trim()
      ? raw.artist.trim().slice(0, 100)
      : source === 'radio'
        ? 'Live Radio'
        : source === 'itunes'
          ? 'iTunes Artist'
          : 'Unknown Artist';

    const isLive = Boolean(raw.isLive) || source === 'radio';
    const isPreview = !isLive && (Boolean(raw.isPreview) || source === 'itunes');

    const rawDur = Number(raw.duration);
    const duration = isLive
      ? 0
      : Number.isFinite(rawDur) && rawDur > 0
        ? rawDur
        : isPreview
          ? 30
          : 0;

    let streamUrl = sanitizeAudioMediaUrl(raw.streamUrl);
    if (!streamUrl && source === 'audius') {
      const rawAudiusId = id.startsWith('audius:') ? id.slice(7) : id;
      if (rawAudiusId) {
        streamUrl = `${AUDIUS_BASE}/tracks/${encodeURIComponent(rawAudiusId)}/stream?app_name=${AUDIUS_APP_NAME}`;
      }
    }
    if (!streamUrl) return null;

    const rawArt = typeof raw.artwork === 'string'
      ? raw.artwork
      : typeof raw.artworkUrl === 'string'
        ? raw.artworkUrl
        : '';
    const artwork = sanitizeAudioMediaUrl(rawArt, { allowRelativeAssets: true });

    return {
      id,
      source,
      title,
      artist,
      artwork,
      artworkUrl: artwork, // Alias kept for backward compatibility
      duration,
      streamUrl,
      isPreview,
      isLive,
    };
  };

  /*
   * TODO (Future Database Migration — `audio_preferences` table):
   * Swap these localStorage calls with Supabase/Firebase reads & upserts on:
   *   `audio_preferences` (`id`, `profile_id`, `default_track_json`, `last_source`,
   *                        `selected_track_id`, `is_muted`, `volume`, `updated_at`).
   * Keep normalized track objects (including `source`, `isPreview`, `isLive`) so
   * multi-source defaults restore consistently across devices.
   */
  const AudioStore = {
    ALLOWED_SOURCES: ['audius', 'itunes', 'radio'],
    DEFAULT_VOLUME: AUDIO_DEFAULT_VOLUME,
    sanitizeMediaUrl: sanitizeAudioMediaUrl,
    normalizeTrack: normalizeStoredTrack,

    getSelectedTrack() {
      try {
        const raw = window.localStorage.getItem(AUDIO_TRACK_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        const normalized = normalizeStoredTrack(parsed);
        if (!normalized) {
          window.localStorage.removeItem(AUDIO_TRACK_STORAGE_KEY);
          return null;
        }
        return normalized;
      } catch {
        try {
          window.localStorage.removeItem(AUDIO_TRACK_STORAGE_KEY);
        } catch {
          // Ignore storage removal errors
        }
        return null;
      }
    },

    saveSelectedTrack(track) {
      const normalized = normalizeStoredTrack(track);
      if (!normalized) return false;
      try {
        window.localStorage.setItem(
          AUDIO_TRACK_STORAGE_KEY,
          JSON.stringify({
            id: normalized.id,
            source: normalized.source,
            title: normalized.title,
            artist: normalized.artist,
            artwork: normalized.artwork,
            duration: normalized.duration,
            streamUrl: normalized.streamUrl,
            isPreview: normalized.isPreview,
            isLive: normalized.isLive,
          })
        );
        window.localStorage.setItem(AUDIO_SOURCE_STORAGE_KEY, normalized.source);
        return true;
      } catch {
        return false;
      }
    },

    getLastSource() {
      try {
        const raw = window.localStorage.getItem(AUDIO_SOURCE_STORAGE_KEY);
        if (raw && ALLOWED_AUDIO_SOURCES.has(raw)) {
          return raw;
        }
      } catch {
        // Ignore restricted storage
      }
      const savedTrack = this.getSelectedTrack();
      return savedTrack?.source || 'audius';
    },

    saveLastSource(source) {
      if (!ALLOWED_AUDIO_SOURCES.has(source)) return false;
      try {
        window.localStorage.setItem(AUDIO_SOURCE_STORAGE_KEY, source);
        return true;
      } catch {
        return false;
      }
    },

    getLikedIds() {
      try {
        const raw = window.localStorage.getItem(AUDIO_LIKED_STORAGE_KEY);
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
          window.localStorage.removeItem(AUDIO_LIKED_STORAGE_KEY);
          return new Set();
        }
        const cleaned = parsed
          .filter((item) => typeof item === 'string' && item.trim())
          .map((item) => item.trim());
        return new Set(cleaned);
      } catch {
        try {
          window.localStorage.removeItem(AUDIO_LIKED_STORAGE_KEY);
        } catch {
          // Ignore storage removal errors
        }
        return new Set();
      }
    },

    saveLikedIds(likedSet) {
      try {
        const arr = Array.from(likedSet || []).filter((id) => typeof id === 'string' && id.trim());
        window.localStorage.setItem(AUDIO_LIKED_STORAGE_KEY, JSON.stringify(arr));
        return true;
      } catch {
        return false;
      }
    },

    getVolume() {
      try {
        const raw = window.localStorage.getItem(AUDIO_VOLUME_STORAGE_KEY);
        if (raw === null) return AUDIO_DEFAULT_VOLUME;
        const num = Number(raw);
        if (!Number.isFinite(num) || num < 0 || num > 1) {
          window.localStorage.removeItem(AUDIO_VOLUME_STORAGE_KEY);
          return AUDIO_DEFAULT_VOLUME;
        }
        return num;
      } catch {
        return AUDIO_DEFAULT_VOLUME;
      }
    },

    saveVolume(volume) {
      try {
        const clamped = Math.min(1, Math.max(0, Number(volume)));
        if (!Number.isFinite(clamped)) return false;
        window.localStorage.setItem(AUDIO_VOLUME_STORAGE_KEY, String(Math.round(clamped * 100) / 100));
        return true;
      } catch {
        return false;
      }
    },

    getMuted() {
      try {
        return window.localStorage.getItem(AUDIO_MUTED_STORAGE_KEY) === 'true';
      } catch {
        return false;
      }
    },

    saveMuted(muted) {
      try {
        window.localStorage.setItem(AUDIO_MUTED_STORAGE_KEY, String(Boolean(muted)));
        return true;
      } catch {
        return false;
      }
    },
  };

  /* ========================================================================
     Profile Engagement Stats Adapter (window.StatsStore)
     Visits (with NFC/QR scan tracking), Followers & Likes toggles
     ======================================================================== */
  const cloneDefaultStats = () => ({ ...DEFAULT_STATS_RECORD });

  const sanitizeNonNegInt = (value, fallback) => {
    const num = Number(value);
    if (!Number.isFinite(num) || num < 0) return fallback;
    return Math.floor(num);
  };

  const normalizeStatsRecord = (raw) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return cloneDefaultStats();
    }

    const rawVisits = Number(raw.visits);
    const rawFollowers = Number(raw.followers);
    const rawLikes = Number(raw.likes);
    if (
      (raw.visits !== undefined && (!Number.isFinite(rawVisits) || rawVisits < 0)) ||
      (raw.followers !== undefined && (!Number.isFinite(rawFollowers) || rawFollowers < 0)) ||
      (raw.likes !== undefined && (!Number.isFinite(rawLikes) || rawLikes < 0))
    ) {
      return cloneDefaultStats();
    }

    const lastVisitRaw = Number(raw.lastVisitAt);
    return {
      visits: sanitizeNonNegInt(raw.visits, DEFAULT_STATS_RECORD.visits),
      followers: sanitizeNonNegInt(raw.followers, DEFAULT_STATS_RECORD.followers),
      likes: sanitizeNonNegInt(raw.likes, DEFAULT_STATS_RECORD.likes),
      hasFollowed: Boolean(raw.hasFollowed),
      hasLiked: Boolean(raw.hasLiked),
      lastVisitAt: Number.isFinite(lastVisitRaw) && lastVisitRaw > 0 ? Math.floor(lastVisitRaw) : null,
      updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt.trim() ? raw.updatedAt : null,
    };
  };

  const readStatsSync = () => {
    try {
      const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
      if (!raw) return cloneDefaultStats();
      const parsed = JSON.parse(raw);
      return normalizeStatsRecord(parsed);
    } catch {
      return cloneDefaultStats();
    }
  };

  const writeStatsSync = (record) => {
    try {
      window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(record));
      return true;
    } catch {
      return false;
    }
  };

  const readSessionFlag = () => {
    try {
      return window.sessionStorage.getItem(VISIT_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  };

  const writeSessionFlag = () => {
    try {
      window.sessionStorage.setItem(VISIT_SESSION_KEY, '1');
    } catch {
      // Ignore restricted sessionStorage
    }
  };

  const StatsStore = {
    async get() {
      return readStatsSync();
    },

    async recordVisit({ force = false, cooldownMs = DEFAULT_VISIT_COOLDOWN_MS } = {}) {
      const current = readStatsSync();

      // TODO: Once Supabase Auth is connected, logged-in card owners editing
      // their own profile (`window.AppAuth?.isOwner === true`) will not inflate visit counts.
      if (window.AppAuth?.isOwner === true) {
        return { stats: current, incremented: false, isCardScan: false };
      }

      let isCardScan = false;
      let hasTestScan = false;
      try {
        const params = new URLSearchParams(window.location.search);
        const src = (params.get('src') || '').toLowerCase();
        isCardScan = src === 'card' || src === 'nfc' || src === 'qr';
        hasTestScan = params.get('scan') === '1';
        if (hasTestScan) {
          isCardScan = true;
          params.delete('scan');
          const qs = params.toString();
          const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
          window.history.replaceState(null, '', nextUrl);
        }
      } catch {
        // Ignore URL parsing issues
      }

      const now = Date.now();
      const sessionCounted = readSessionFlag();
      const cooldownPassed = !current.lastVisitAt || now - current.lastVisitAt >= cooldownMs;
      const shouldIncrement = force || hasTestScan || (!sessionCounted && cooldownPassed);

      if (!shouldIncrement) {
        return { stats: current, incremented: false, isCardScan };
      }

      /*
       * TODO (Future Database Migration):
       * Call a Supabase PostgreSQL RPC so real cross-device NFC/QR card scans
       * increment atomically and globally on the server:
       *   const { data } = await supabase.rpc('increment_profile_visit', { profile_slug });
       */
      const updated = {
        ...current,
        visits: current.visits + 1,
        lastVisitAt: now,
        updatedAt: new Date(now).toISOString(),
      };
      writeStatsSync(updated);
      writeSessionFlag();
      return { stats: updated, incremented: true, isCardScan };
    },

    async toggleFollow() {
      const current = readStatsSync();
      const nextFollowed = !current.hasFollowed;
      const nextCount = nextFollowed
        ? current.followers + 1
        : Math.max(0, current.followers - 1);

      /*
       * TODO (Future Database Migration):
       * Persist follow toggle via authenticated endpoint / RPC on `profiles.followers_count`.
       */
      const updated = {
        ...current,
        hasFollowed: nextFollowed,
        followers: nextCount,
        updatedAt: new Date().toISOString(),
      };
      writeStatsSync(updated);
      return updated;
    },

    async toggleLike() {
      const current = readStatsSync();
      const nextLiked = !current.hasLiked;
      const nextCount = nextLiked
        ? current.likes + 1
        : Math.max(0, current.likes - 1);

      /*
       * TODO (Future Database Migration):
       * Persist profile like toggle via endpoint / RPC on `profiles.likes_count`.
       */
      const updated = {
        ...current,
        hasLiked: nextLiked,
        likes: nextCount,
        updatedAt: new Date().toISOString(),
      };
      writeStatsSync(updated);
      return updated;
    },
  };

  /* ========================================================================
     Game Accounts Adapter (window.GamesStore)
     Supports 14 PH presets + custom + legacy v2.0 automatic migration
     ======================================================================== */
  const inferLegacyGameKey = (name) => {
    const n = String(name || '').toLowerCase();
    if (n.includes('mobile legends') || /\bmlbb\b|\bml\b/.test(n)) return 'mlbb';
    if (n.includes('roblox')) return 'roblox';
    if (n.includes('call of duty') || /\bcodm\b|\bcod\b/.test(n)) return 'codm';
    if (n.includes('wild rift')) return 'wildrift';
    if (n.includes('valorant')) return 'valorant';
    if (n.includes('genshin')) return 'genshin';
    if (n.includes('star rail') || /\bhsr\b/.test(n)) return 'hsr';
    if (n.includes('wuthering') || /\bwuwa\b/.test(n)) return 'wuwa';
    if (n.includes('honor of kings') || /\bhok\b/.test(n)) return 'hok';
    if (n.includes('pubg')) return 'pubgm';
    if (n.includes('free fire')) return 'freefire';
    if (n.includes('minecraft')) return 'minecraft';
    if (n.includes('steam') || n.includes('dota')) return 'steam';
    if (n.includes('clash of clans') || /\bcoc\b/.test(n)) return 'coc';
    return 'custom';
  };

  const deriveCustomShortCode = (name) => {
    const clean = String(name || '').trim();
    const paren = clean.match(/\(([^)]{1,4})\)/);
    if (paren && paren[1]) return paren[1].trim().toUpperCase().slice(0, 4);
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length >= 3) return (words[0][0] + words[1][0] + words[2][0]).toUpperCase();
    if (words.length === 2) return (words[0][0] + words[1][0]).toUpperCase();
    return clean.slice(0, 3).toUpperCase() || 'GM';
  };

  const migrateLegacyGameRecord = (raw, idx) => {
    const rawName = typeof raw.game === 'string'
      ? raw.game.trim()
      : typeof raw.gameName === 'string'
        ? raw.gameName.trim()
        : '';
    const rawIgn = typeof raw.ign === 'string' ? raw.ign.trim() : '';
    const rawId = typeof raw.idNumber === 'string'
      ? raw.idNumber.trim()
      : typeof raw.gameId === 'string'
        ? raw.gameId.trim()
        : '';
    if (!rawName || !rawId) return null;

    const key = inferLegacyGameKey(rawName);
    const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `game-${idx + 1}`;
    const now = new Date().toISOString();

    if (key === 'mlbb') {
      const m = rawId.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      const userId = m ? m[1].trim() : rawId;
      const serverId = m ? m[2].trim() : '';
      const pill = serverId ? `${userId} (${serverId})` : userId;
      return {
        id, gameKey: 'mlbb', gameName: 'Mobile Legends (MLBB)', shortCode: 'ML',
        fields: { ign: rawIgn || 'Player', userId, serverId },
        primaryMeta: rawIgn || 'Player', highlightPill: pill, copyValue: pill, copyLabel: 'Copy ID',
        sortOrder: idx, updatedAt: now,
      };
    }

    if (key === 'roblox') {
      const cleanUser = rawId.replace(/^@+/, '').trim();
      return {
        id, gameKey: 'roblox', gameName: 'Roblox', shortCode: 'RBX',
        fields: { displayName: rawIgn || cleanUser, username: cleanUser },
        primaryMeta: rawIgn || cleanUser, highlightPill: `@${cleanUser}`, copyValue: cleanUser, copyLabel: 'Copy @User',
        sortOrder: idx, updatedAt: now,
      };
    }

    if (key === 'codm') {
      return {
        id, gameKey: 'codm', gameName: 'Call of Duty: Mobile', shortCode: 'CODM',
        fields: { ign: rawIgn || 'Player', uid: rawId },
        primaryMeta: rawIgn || 'Player', highlightPill: rawId, copyValue: rawId, copyLabel: 'Copy UID',
        sortOrder: idx, updatedAt: now,
      };
    }

    return {
      id, gameKey: 'custom', gameName: rawName, shortCode: deriveCustomShortCode(rawName),
      fields: { customGameName: rawName, accountName: rawIgn || 'Player', idValue: rawId },
      primaryMeta: rawIgn || 'Player', highlightPill: rawId, copyValue: rawId, copyLabel: 'Copy ID',
      sortOrder: idx, updatedAt: now,
    };
  };

  const normalizeGameRecord = (raw, idx = 0) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

    if (typeof raw.gameKey !== 'string' || !raw.gameKey.trim()) {
      return migrateLegacyGameRecord(raw, idx);
    }

    const gameName = typeof raw.gameName === 'string' ? raw.gameName.trim().slice(0, 60) : '';
    const copyValue = typeof raw.copyValue === 'string' ? raw.copyValue.trim().slice(0, 80) : '';
    if (!gameName || !copyValue) return null;

    const cleanFields = {};
    if (raw.fields && typeof raw.fields === 'object' && !Array.isArray(raw.fields)) {
      Object.entries(raw.fields).forEach(([k, v]) => {
        if (typeof v === 'string') cleanFields[k] = v.trim().slice(0, 80);
      });
    }

    return {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `game-${Date.now().toString(36)}-${idx}`,
      gameKey: raw.gameKey.trim().toLowerCase(),
      gameName,
      shortCode: typeof raw.shortCode === 'string' && raw.shortCode.trim()
        ? raw.shortCode.trim().toUpperCase().slice(0, 4)
        : deriveCustomShortCode(gameName),
      fields: cleanFields,
      primaryMeta: typeof raw.primaryMeta === 'string' ? raw.primaryMeta.trim().slice(0, 80) : '',
      highlightPill: typeof raw.highlightPill === 'string' && raw.highlightPill.trim()
        ? raw.highlightPill.trim().slice(0, 80)
        : copyValue,
      copyValue,
      copyLabel: typeof raw.copyLabel === 'string' && raw.copyLabel.trim()
        ? raw.copyLabel.trim().slice(0, 20)
        : 'Copy ID',
      sortOrder: Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : idx,
      updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt.trim()
        ? raw.updatedAt
        : new Date().toISOString(),
    };
  };

  const sortGamesOrder = (list) =>
    [...list]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item, idx) => ({ ...item, sortOrder: idx }));

  const createGameId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `game-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  };

  let defaultGamesSeed = [];

  const cloneSeedGames = (fallbackDefaults) => {
    const src = Array.isArray(fallbackDefaults) && fallbackDefaults.length > 0
      ? fallbackDefaults
      : defaultGamesSeed;
    return sortGamesOrder(src.map((item, idx) => normalizeGameRecord(item, idx)).filter(Boolean));
  };

  const LEGACY_GAME_NAMES = new Set([
    'augustflow.',
    'augustflow',
    'aeriflow',
    'august.',
    'august',
  ]);

  const readGamesSync = (fallbackDefaults) => {
    try {
      const raw = window.localStorage.getItem(GAMES_STORAGE_KEY);
      if (raw === null) return cloneSeedGames(fallbackDefaults);
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return cloneSeedGames(fallbackDefaults);
      if (parsed.length === 0) return [];
      const normalized = parsed.map((item, idx) => normalizeGameRecord(item, idx));
      if (normalized.some((item) => item === null)) return cloneSeedGames(fallbackDefaults);
      let migrated = false;
      const upgraded = normalized.map((item) => {
        let changed = false;
        const nextFields = item.fields && typeof item.fields === 'object' ? { ...item.fields } : {};
        ['ign', 'accountName', 'displayName'].forEach((fk) => {
          if (typeof nextFields[fk] === 'string' && LEGACY_GAME_NAMES.has(nextFields[fk].trim().toLowerCase())) {
            nextFields[fk] = 'M&N Card';
            changed = true;
          }
        });
        let nextPrimary = item.primaryMeta;
        if (typeof nextPrimary === 'string' && LEGACY_GAME_NAMES.has(nextPrimary.trim().toLowerCase())) {
          nextPrimary = 'M&N Card';
          changed = true;
        }
        if (changed) {
          migrated = true;
          return { ...item, fields: nextFields, primaryMeta: nextPrimary };
        }
        return item;
      });
      const ordered = sortGamesOrder(upgraded);
      if (migrated) {
        writeGamesSync(ordered);
      }
      return ordered;
    } catch {
      return cloneSeedGames(fallbackDefaults);
    }
  };

  const writeGamesSync = (items) => {
    try {
      window.localStorage.setItem(GAMES_STORAGE_KEY, JSON.stringify(items));
      return true;
    } catch {
      return false;
    }
  };

  /*
   * TODO (Future Database Migration — `game_accounts` table):
   * Swap localStorage calls with Supabase CRUD scoped by `profile_id`:
   *   `game_accounts` (`id`, `profile_id`, `game_key`, `game_name`, `short_code`,
   *                    `fields_json`, `copy_value`, `copy_label`, `sort_order`, `updated_at`).
   */
  const GamesStore = {
    initDefaults(seedArray) {
      defaultGamesSeed = cloneSeedGames(seedArray);
      return cloneSeedGames();
    },

    async getAll(fallbackDefaults) {
      return readGamesSync(fallbackDefaults);
    },

    async add(record) {
      const current = readGamesSync();
      const item = normalizeGameRecord(
        { ...record, id: createGameId(), sortOrder: current.length, updatedAt: new Date().toISOString() },
        current.length
      );
      if (!item) throw new Error('Invalid game account record.');
      const updated = sortGamesOrder([...current, item]);
      const persisted = writeGamesSync(updated);
      return { item, items: updated, persisted };
    },

    async update(id, updates) {
      const current = readGamesSync();
      const idx = current.findIndex((item) => item.id === id);
      if (idx === -1) throw new Error('Game account could not be found.');
      const next = normalizeGameRecord(
        { ...current[idx], ...updates, id, sortOrder: current[idx].sortOrder, updatedAt: new Date().toISOString() },
        idx
      );
      if (!next) throw new Error('Invalid game account update.');
      const updated = current.map((item) => (item.id === id ? next : item));
      const persisted = writeGamesSync(updated);
      return { item: next, items: updated, persisted };
    },

    async remove(id) {
      const current = readGamesSync();
      const updated = sortGamesOrder(current.filter((item) => item.id !== id));
      const persisted = writeGamesSync(updated);
      return { items: updated, persisted };
    },

    async reorder(orderedIds) {
      const current = readGamesSync();
      if (!Array.isArray(orderedIds)) return { items: current, persisted: false };
      const byId = new Map(current.map((item) => [item.id, item]));
      const next = [];
      orderedIds.forEach((id) => {
        const found = byId.get(id);
        if (found) {
          next.push(found);
          byId.delete(id);
        }
      });
      byId.forEach((rem) => next.push(rem));
      const normalized = next.map((item, idx) => ({
        ...item,
        sortOrder: idx,
        updatedAt: new Date().toISOString(),
      }));
      const persisted = writeGamesSync(normalized);
      return { items: normalized, persisted };
    },

    async resetDefaults(fallbackDefaults) {
      try {
        window.localStorage.removeItem(GAMES_STORAGE_KEY);
      } catch {
        // Ignore restricted storage errors
      }
      return cloneSeedGames(fallbackDefaults);
    },
  };

  /* ========================================================================
     Supabase Multi-Tenant Bridge (Method 2 — Active when ?u=<slug> & configured)
     Falls back 100% seamlessly to localStorage when unconfigured or no ?u=.
     ======================================================================== */
  const dataUrlToBlob = (dataUrl) => {
    const parts = String(dataUrl || '').split(',');
    if (parts.length !== 2) throw new Error('Invalid image data.');
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const binary = atob(parts[1]);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  };

  const getCardCtx = async () => {
    if (window.AppCard && typeof window.AppCard.ready === 'function') {
      return window.AppCard.ready();
    }
    return { mode: 'local', isSupabaseMode: false, canEdit: true, profile: null };
  };

  const isRemoteCard = (ctx) => Boolean(
    ctx &&
    ctx.isSupabaseMode &&
    ctx.profile &&
    (ctx.mode === 'active' || ctx.mode === 'suspended') &&
    window.AppAuth?.getClient?.()
  );

  const isUuid = (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(val || ''));

  const getPerSlugStatsKey = (slug) => `mn_stats_local_${slug}`;
  const getPerSlugVisitKey = (slug) => `mn_visit_counted_${slug}`;

  const readPerSlugToggle = (slug) => {
    try {
      const raw = window.localStorage.getItem(getPerSlugStatsKey(slug));
      if (!raw) return { hasFollowed: false, hasLiked: false };
      const p = JSON.parse(raw);
      return { hasFollowed: Boolean(p?.hasFollowed), hasLiked: Boolean(p?.hasLiked) };
    } catch {
      return { hasFollowed: false, hasLiked: false };
    }
  };

  const writePerSlugToggle = (slug, state) => {
    try {
      window.localStorage.setItem(getPerSlugStatsKey(slug), JSON.stringify(state));
    } catch {
      // Ignore restricted storage
    }
  };

  const mapSocialRow = (r, idx) => ({
    id: r.id,
    platform: r.platform || 'website',
    label: r.label || 'Link',
    handle: r.handle || '',
    url: r.url || 'https://example.com',
    sortOrder: Number.isFinite(Number(r.sort_order)) ? Number(r.sort_order) : idx,
    updatedAt: r.updated_at || new Date().toISOString(),
  });

  const mapMomentRow = (r) => ({
    id: r.id,
    imageUrl: r.image_url,
    caption: r.caption || 'Moment',
    reaction: r.reaction || '❤️',
    source: 'remote',
    createdAt: r.created_at || '',
    updatedAt: r.updated_at || r.created_at || '',
  });

  const mapNotebookRow = (r) => ({
    id: r.id,
    imageUrl: r.image_url,
    caption: r.caption || 'Memory snapshot',
    noteLabel: typeof r.note_label === 'string' ? r.note_label : '',
    noteText: typeof r.note_text === 'string' ? r.note_text : '',
    sticker: r.sticker || undefined,
    source: 'remote',
    createdAt: r.created_at || new Date().toISOString(),
    updatedAt: r.updated_at || undefined,
  });

  const mapGameRow = (r, idx) => {
    const extra = r.extra_fields && typeof r.extra_fields === 'object' ? r.extra_fields : {};
    return normalizeGameRecord(
      {
        id: r.id,
        gameKey: r.game_key || 'custom',
        gameName: r.game_name,
        shortCode: extra.shortCode || deriveCustomShortCode(r.game_name),
        fields: extra.fields || { ign: r.ign || '', idValue: r.game_id_number || '' },
        primaryMeta: extra.primaryMeta || r.ign || '',
        highlightPill: extra.highlightPill || r.game_id_number || '',
        copyValue: extra.copyValue || r.game_id_number || '',
        copyLabel: extra.copyLabel || 'Copy ID',
        sortOrder: Number.isFinite(Number(r.sort_order)) ? Number(r.sort_order) : idx,
        updatedAt: r.updated_at || new Date().toISOString(),
      },
      idx,
    );
  };

  // Wrap BannerStore
  const localBanner = { get: BannerStore.get, save: BannerStore.save, remove: BannerStore.remove };
  BannerStore.get = async () => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localBanner.get();
    return {
      url: ctx.profile.banner_url || null,
      source: ctx.profile.banner_url ? 'remote' : 'default',
      updatedAt: ctx.profile.updated_at || null,
    };
  };
  BannerStore.save = async (file) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localBanner.save(file);
    if (!ctx.canEdit) throw new Error('Sign in as the card owner to change the banner.');
    validateImageFile(file);
    const dataUrl = await compressImageFile(file, MAX_BANNER_WIDTH, BANNER_JPEG_QUALITY);
    const blob = dataUrlToBlob(dataUrl);
    const oldUrl = ctx.profile.banner_url;
    const publicUrl = await window.AppAuth.uploadMediaBlob(ctx.profile.id, 'banner', blob);
    const nowIso = new Date().toISOString();
    const { error } = await window.AppAuth.getClient()
      .from('profiles')
      .update({ banner_url: publicUrl, updated_at: nowIso })
      .eq('id', ctx.profile.id);
    if (error) {
      await window.AppAuth.removeMediaByUrl(publicUrl);
      throw new Error(error.message || 'Could not save banner.');
    }
    window.AppCard.setProfilePatch({ banner_url: publicUrl, updated_at: nowIso });
    if (oldUrl && oldUrl !== publicUrl) {
      window.AppAuth.removeMediaByUrl(oldUrl);
    }
    return { record: { url: publicUrl, source: 'remote', updatedAt: nowIso }, persisted: true };
  };
  BannerStore.remove = async () => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localBanner.remove();
    if (!ctx.canEdit) return createDefaultRecord();
    const oldUrl = ctx.profile.banner_url;
    const nowIso = new Date().toISOString();
    await window.AppAuth.getClient()
      .from('profiles')
      .update({ banner_url: null, updated_at: nowIso })
      .eq('id', ctx.profile.id);
    window.AppCard.setProfilePatch({ banner_url: null, updated_at: nowIso });
    if (oldUrl) window.AppAuth.removeMediaByUrl(oldUrl);
    return createDefaultRecord();
  };

  // Wrap ProfileStore
  const localProfile = {
    get: ProfileStore.get,
    save: ProfileStore.save,
    resetAvatar: ProfileStore.resetAvatar,
    resetDefaults: ProfileStore.resetDefaults,
  };
  ProfileStore.get = async (fallbackDefaults) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localProfile.get(fallbackDefaults);
    const p = ctx.profile;
    return normalizeProfileRecord(
      {
        displayName: p.display_name,
        handle: p.handle,
        welcomeBadge: p.welcome_badge,
        noteHeading: p.note_heading,
        noteSubtitle: p.note_subtitle,
        noteBio: p.note_bio,
        tags: Array.isArray(p.note_tags) ? p.note_tags : [],
        avatarUrl: p.avatar_url || defaultProfileSeed.avatarUrl,
        avatarSource: p.avatar_url ? 'remote' : 'default',
        updatedAt: p.updated_at || null,
      },
      fallbackDefaults || defaultProfileSeed,
    );
  };
  ProfileStore.save = async (updates = {}, avatarFile = null) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localProfile.save(updates, avatarFile);
    if (!ctx.canEdit) throw new Error('Sign in as the card owner to edit this profile.');
    const oldAvatarUrl = ctx.profile.avatar_url;
    let nextAvatarUrl = oldAvatarUrl;
    if (avatarFile) {
      validateImageFile(avatarFile);
      const dataUrl = await cropSquareImageFile(avatarFile, AVATAR_SIZE, AVATAR_JPEG_QUALITY);
      const blob = dataUrlToBlob(dataUrl);
      nextAvatarUrl = await window.AppAuth.uploadMediaBlob(ctx.profile.id, 'avatar', blob);
    } else if (updates.avatarSource === 'default') {
      nextAvatarUrl = null;
    }

    const nowIso = new Date().toISOString();
    // Never mutate slug, role, status, or user_id here
    const patch = {
      display_name: (updates.displayName ?? ctx.profile.display_name ?? 'M&N Card').trim().slice(0, MAX_DISPLAY_NAME),
      handle: normalizeHandle(updates.handle ?? ctx.profile.handle, `@${ctx.slug}`),
      welcome_badge: String(updates.welcomeBadge ?? ctx.profile.welcome_badge ?? '').trim().slice(0, MAX_WELCOME_BADGE),
      note_heading: String(updates.noteHeading ?? ctx.profile.note_heading ?? "Flow's note").trim().slice(0, MAX_NOTE_HEADING),
      note_subtitle: String(updates.noteSubtitle ?? ctx.profile.note_subtitle ?? '').trim().slice(0, MAX_NOTE_SUBTITLE),
      note_bio: String(updates.noteBio ?? ctx.profile.note_bio ?? '').trim().slice(0, MAX_NOTE_BIO),
      note_tags: updates.tags !== undefined ? normalizeTags(updates.tags, []) : (ctx.profile.note_tags || []),
      avatar_url: nextAvatarUrl,
      updated_at: nowIso,
    };

    const { error } = await window.AppAuth.getClient()
      .from('profiles')
      .update(patch)
      .eq('id', ctx.profile.id);
    if (error) {
      if (avatarFile && nextAvatarUrl && nextAvatarUrl !== oldAvatarUrl) {
        await window.AppAuth.removeMediaByUrl(nextAvatarUrl);
      }
      throw new Error(error.message || 'Could not update profile.');
    }

    window.AppCard.setProfilePatch(patch);
    if (oldAvatarUrl && oldAvatarUrl !== nextAvatarUrl) {
      window.AppAuth.removeMediaByUrl(oldAvatarUrl);
    }
    const record = normalizeProfileRecord(
      {
        displayName: patch.display_name,
        handle: patch.handle,
        welcomeBadge: patch.welcome_badge,
        noteHeading: patch.note_heading,
        noteSubtitle: patch.note_subtitle,
        noteBio: patch.note_bio,
        tags: patch.note_tags,
        avatarUrl: patch.avatar_url || defaultProfileSeed.avatarUrl,
        avatarSource: patch.avatar_url ? 'remote' : 'default',
        updatedAt: nowIso,
      },
      defaultProfileSeed,
    );
    return { record, persisted: true };
  };
  ProfileStore.resetAvatar = async (fallbackAvatarUrl) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localProfile.resetAvatar(fallbackAvatarUrl);
    if (!ctx.canEdit) return { record: await ProfileStore.get(), persisted: false };
    const oldAvatarUrl = ctx.profile.avatar_url;
    const nowIso = new Date().toISOString();
    await window.AppAuth.getClient()
      .from('profiles')
      .update({ avatar_url: null, updated_at: nowIso })
      .eq('id', ctx.profile.id);
    window.AppCard.setProfilePatch({ avatar_url: null, updated_at: nowIso });
    if (oldAvatarUrl) window.AppAuth.removeMediaByUrl(oldAvatarUrl);
    return { record: await ProfileStore.get(), persisted: true };
  };

  // Wrap ThemeStore (visitor previews stay local; owner saves persist to profiles.theme_id)
  const localTheme = { get: ThemeStore.get, save: ThemeStore.save };
  ThemeStore.get = async () => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localTheme.get();
    if (!ctx.canEdit) {
      try {
        const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && ALLOWED_THEME_IDS.has(parsed.themeId)) {
            return { themeId: parsed.themeId, updatedAt: parsed.updatedAt || null };
          }
        }
      } catch {
        // Ignore
      }
    }
    const dbTheme = ALLOWED_THEME_IDS.has(ctx.profile.theme_id) ? ctx.profile.theme_id : DEFAULT_THEME_ID;
    return { themeId: dbTheme, updatedAt: ctx.profile.updated_at || null };
  };
  ThemeStore.save = async (themeId) => {
    const localRes = await localTheme.save(themeId);
    const ctx = await getCardCtx();
    if (isRemoteCard(ctx) && ctx.canEdit) {
      await window.AppAuth.getClient()
        .from('profiles')
        .update({ theme_id: themeId, updated_at: new Date().toISOString() })
        .eq('id', ctx.profile.id);
      window.AppCard.setProfilePatch({ theme_id: themeId });
    }
    return localRes;
  };

  // Wrap SocialsStore
  const localSocials = {
    getAll: SocialsStore.getAll,
    add: SocialsStore.add,
    update: SocialsStore.update,
    remove: SocialsStore.remove,
    reorder: SocialsStore.reorder,
  };
  SocialsStore.getAll = async (fallbackDefaults) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localSocials.getAll(fallbackDefaults);
    return (ctx.socials || []).map(mapSocialRow);
  };
  SocialsStore.add = async ({ platform, label, handle, url }) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localSocials.add({ platform, label, handle, url });
    if (!ctx.canEdit) throw new Error('Sign in to edit social links.');
    const safeUrl = normalizeAndValidateSocialUrl(url);
    const cleanPlatform = typeof platform === 'string' && ALLOWED_PLATFORMS.has(platform.toLowerCase())
      ? platform.toLowerCase()
      : 'website';
    const cleanLabel = String(label || '').trim().slice(0, MAX_SOCIAL_LABEL);
    if (!cleanLabel) throw new Error('Please enter a label for this link.');
    const cleanHandle = String(handle || '').trim().slice(0, MAX_SOCIAL_HANDLE);
    const sortOrder = (ctx.socials || []).length;
    const { data, error } = await window.AppAuth.getClient()
      .from('socials')
      .insert({
        profile_id: ctx.profile.id,
        platform: cleanPlatform,
        label: cleanLabel,
        handle: cleanHandle,
        url: safeUrl,
        sort_order: sortOrder,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Could not add social link.');
    ctx.socials = [...(ctx.socials || []), data];
    return { item: mapSocialRow(data, sortOrder), items: ctx.socials.map(mapSocialRow), persisted: true };
  };
  SocialsStore.update = async (id, { platform, label, handle, url }) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localSocials.update(id, { platform, label, handle, url });
    if (!ctx.canEdit) throw new Error('Sign in to edit social links.');
    const safeUrl = normalizeAndValidateSocialUrl(url);
    const cleanPlatform = typeof platform === 'string' && ALLOWED_PLATFORMS.has(platform.toLowerCase())
      ? platform.toLowerCase()
      : 'website';
    const cleanLabel = String(label || '').trim().slice(0, MAX_SOCIAL_LABEL);
    if (!cleanLabel) throw new Error('Please enter a label for this link.');
    const cleanHandle = String(handle || '').trim().slice(0, MAX_SOCIAL_HANDLE);
    const { data, error } = await window.AppAuth.getClient()
      .from('socials')
      .update({ platform: cleanPlatform, label: cleanLabel, handle: cleanHandle, url: safeUrl })
      .eq('id', id)
      .eq('profile_id', ctx.profile.id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Could not update social link.');
    ctx.socials = (ctx.socials || []).map((r) => (r.id === id ? data : r));
    return { item: mapSocialRow(data, 0), items: ctx.socials.map(mapSocialRow), persisted: true };
  };
  SocialsStore.remove = async (id) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localSocials.remove(id);
    if (!ctx.canEdit) throw new Error('Sign in to remove social links.');
    const { error } = await window.AppAuth.getClient()
      .from('socials')
      .delete()
      .eq('id', id)
      .eq('profile_id', ctx.profile.id);
    if (error) throw new Error(error.message || 'Could not remove social link.');
    ctx.socials = (ctx.socials || []).filter((r) => r.id !== id);
    return { items: ctx.socials.map(mapSocialRow), persisted: true };
  };
  SocialsStore.reorder = async (orderedIds) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localSocials.reorder(orderedIds);
    if (!ctx.canEdit || !Array.isArray(orderedIds)) return { items: (ctx.socials || []).map(mapSocialRow), persisted: false };
    const byId = new Map((ctx.socials || []).map((r) => [r.id, r]));
    const nextRows = [];
    orderedIds.forEach((id) => {
      const found = byId.get(id);
      if (found) {
        nextRows.push(found);
        byId.delete(id);
      }
    });
    byId.forEach((rem) => nextRows.push(rem));
    const client = window.AppAuth.getClient();
    await Promise.all(
      nextRows.map((row, idx) =>
        client.from('socials').update({ sort_order: idx }).eq('id', row.id).eq('profile_id', ctx.profile.id)
      )
    );
    ctx.socials = nextRows.map((r, idx) => ({ ...r, sort_order: idx }));
    return { items: ctx.socials.map(mapSocialRow), persisted: true };
  };

  // Wrap MomentsStore
  const localMoments = {
    getAll: MomentsStore.getAll,
    add: MomentsStore.add,
    update: MomentsStore.update,
    remove: MomentsStore.remove,
  };
  MomentsStore.getAll = async (fallbackDefaults) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localMoments.getAll(fallbackDefaults);
    return (ctx.moments || []).map(mapMomentRow);
  };
  MomentsStore.add = async ({ file, caption, reaction }) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localMoments.add({ file, caption, reaction });
    if (!ctx.canEdit) throw new Error('Sign in to add moments.');
    validateImageFile(file);
    const dataUrl = await compressImageFile(file, MAX_MOMENTS_WIDTH, MOMENTS_JPEG_QUALITY);
    const imageUrl = await window.AppAuth.uploadMediaBlob(ctx.profile.id, 'moments', dataUrlToBlob(dataUrl));
    const cleanCaption = String(caption || '').trim().slice(0, MAX_MOMENT_CAPTION_LENGTH) || 'Memory moment';
    const cleanReaction = String(reaction || '❤️').trim().slice(0, 8) || '❤️';
    const { data, error } = await window.AppAuth.getClient()
      .from('moments')
      .insert({
        profile_id: ctx.profile.id,
        image_url: imageUrl,
        caption: cleanCaption,
        reaction: cleanReaction,
        sort_order: (ctx.moments || []).length,
      })
      .select('*')
      .single();
    if (error || !data) {
      await window.AppAuth.removeMediaByUrl(imageUrl);
      throw new Error(error?.message || 'Could not add moment.');
    }
    ctx.moments = [...(ctx.moments || []), data];
    return { moment: mapMomentRow(data), moments: ctx.moments.map(mapMomentRow), persisted: true };
  };
  MomentsStore.update = async (id, { file, caption, reaction }) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localMoments.update(id, { file, caption, reaction });
    if (!ctx.canEdit) throw new Error('Sign in to update moments.');
    const existing = (ctx.moments || []).find((m) => m.id === id);
    if (!existing) throw new Error('Moment could not be found.');
    let nextUrl = existing.image_url;
    if (file) {
      validateImageFile(file);
      const dataUrl = await compressImageFile(file, MAX_MOMENTS_WIDTH, MOMENTS_JPEG_QUALITY);
      nextUrl = await window.AppAuth.uploadMediaBlob(ctx.profile.id, 'moments', dataUrlToBlob(dataUrl));
    }
    const patch = {
      image_url: nextUrl,
      caption: String(caption ?? existing.caption).trim().slice(0, MAX_MOMENT_CAPTION_LENGTH) || existing.caption,
      reaction: String(reaction ?? existing.reaction).trim().slice(0, 8) || existing.reaction,
    };
    const { data, error } = await window.AppAuth.getClient()
      .from('moments')
      .update(patch)
      .eq('id', id)
      .eq('profile_id', ctx.profile.id)
      .select('*')
      .single();
    if (error || !data) {
      if (file && nextUrl !== existing.image_url) await window.AppAuth.removeMediaByUrl(nextUrl);
      throw new Error(error?.message || 'Could not update moment.');
    }
    if (file && existing.image_url !== nextUrl) {
      window.AppAuth.removeMediaByUrl(existing.image_url);
    }
    ctx.moments = (ctx.moments || []).map((m) => (m.id === id ? data : m));
    return { moment: mapMomentRow(data), moments: ctx.moments.map(mapMomentRow), persisted: true };
  };
  MomentsStore.remove = async (id) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localMoments.remove(id);
    if (!ctx.canEdit) throw new Error('Sign in to remove moments.');
    const existing = (ctx.moments || []).find((m) => m.id === id);
    const { error } = await window.AppAuth.getClient()
      .from('moments')
      .delete()
      .eq('id', id)
      .eq('profile_id', ctx.profile.id);
    if (error) throw new Error(error.message || 'Could not remove moment.');
    if (existing?.image_url) window.AppAuth.removeMediaByUrl(existing.image_url);
    ctx.moments = (ctx.moments || []).filter((m) => m.id !== id);
    return { moments: ctx.moments.map(mapMomentRow), persisted: true };
  };

  // Wrap NotebookStore
  const localNotebook = {
    getPages: NotebookStore.getPages,
    addPage: NotebookStore.addPage,
    updatePageNote: NotebookStore.updatePageNote,
    deletePage: NotebookStore.deletePage,
  };
  NotebookStore.getPages = async () => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localNotebook.getPages();
    const rows = ctx.notebookPages || [];
    if (rows.length === 0) return cloneDefaultPages();
    return rows.map(mapNotebookRow);
  };
  NotebookStore.addPage = async (file, caption = '', noteOptions = {}) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localNotebook.addPage(file, caption, noteOptions);
    if (!ctx.canEdit) throw new Error('Sign in to add notebook pages.');
    validateImageFile(file);
    const dataUrl = await compressImageFile(file, MAX_NOTEBOOK_WIDTH, NOTEBOOK_JPEG_QUALITY);
    const imageUrl = await window.AppAuth.uploadMediaBlob(ctx.profile.id, 'notebook', dataUrlToBlob(dataUrl));
    const { data, error } = await window.AppAuth.getClient()
      .from('notebook_pages')
      .insert({
        profile_id: ctx.profile.id,
        image_url: imageUrl,
        caption: String(caption || '').trim().slice(0, MAX_CAPTION_LENGTH) || 'Memory snapshot',
        note_label: sanitizeNoteLabel(noteOptions?.noteLabel),
        note_text: sanitizeNoteText(noteOptions?.noteText),
        sort_order: (ctx.notebookPages || []).length,
      })
      .select('*')
      .single();
    if (error || !data) {
      await window.AppAuth.removeMediaByUrl(imageUrl);
      throw new Error(error?.message || 'Could not add page.');
    }
    ctx.notebookPages = [...(ctx.notebookPages || []), data];
    return { page: mapNotebookRow(data), pages: ctx.notebookPages.map(mapNotebookRow), persisted: true };
  };
  NotebookStore.updatePageNote = async (pageId, { noteLabel = '', noteText = '' } = {}) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx) || !isUuid(pageId)) return localNotebook.updatePageNote(pageId, { noteLabel, noteText });
    if (!ctx.canEdit) throw new Error('Sign in to edit diary notes.');
    const { data, error } = await window.AppAuth.getClient()
      .from('notebook_pages')
      .update({
        note_label: sanitizeNoteLabel(noteLabel),
        note_text: sanitizeNoteText(noteText),
      })
      .eq('id', pageId)
      .eq('profile_id', ctx.profile.id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Could not save diary note.');
    ctx.notebookPages = (ctx.notebookPages || []).map((p) => (p.id === pageId ? data : p));
    return mapNotebookRow(data);
  };
  NotebookStore.deletePage = async (id) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx) || !isUuid(id)) return localNotebook.deletePage(id);
    if (!ctx.canEdit) return (ctx.notebookPages || []).map(mapNotebookRow);
    const existing = (ctx.notebookPages || []).find((p) => p.id === id);
    await window.AppAuth.getClient()
      .from('notebook_pages')
      .delete()
      .eq('id', id)
      .eq('profile_id', ctx.profile.id);
    if (existing?.image_url) window.AppAuth.removeMediaByUrl(existing.image_url);
    ctx.notebookPages = (ctx.notebookPages || []).filter((p) => p.id !== id);
    return ctx.notebookPages.length > 0 ? ctx.notebookPages.map(mapNotebookRow) : cloneDefaultPages();
  };

  /* ========================================================================
     Favorite Moments Header (Title & Subtitle) + Supabase Graceful Fallback
     ======================================================================== */
  const MOMENTS_HEADER_STORAGE_KEY = 'profile_moments_header_v1';
  const DEFAULT_MOMENTS_TITLE = 'Favorite Moments';
  const DEFAULT_MOMENTS_SUBTITLE = 'Enjoy moments with besties • melt camera';
  const MAX_MOMENTS_TITLE_LEN = 28;
  const MAX_MOMENTS_SUBTITLE_LEN = 56;

  const normalizeMomentsHeader = (raw) => {
    const title = typeof raw?.title === 'string' && raw.title.trim()
      ? raw.title.trim().slice(0, MAX_MOMENTS_TITLE_LEN)
      : DEFAULT_MOMENTS_TITLE;
    const subtitle = typeof raw?.subtitle === 'string'
      ? raw.subtitle.trim().slice(0, MAX_MOMENTS_SUBTITLE_LEN)
      : DEFAULT_MOMENTS_SUBTITLE;
    return { title, subtitle };
  };

  const getMomentsHeaderStorageKey = (ctx) => {
    if (ctx?.isSupabaseMode && ctx.slug) {
      return `${MOMENTS_HEADER_STORAGE_KEY}_${ctx.slug}`;
    }
    return MOMENTS_HEADER_STORAGE_KEY;
  };

  const readMomentsHeaderLocal = (ctx) => {
    try {
      const raw = window.localStorage.getItem(getMomentsHeaderStorageKey(ctx));
      if (!raw) return null;
      return normalizeMomentsHeader(JSON.parse(raw));
    } catch {
      return null;
    }
  };

  const writeMomentsHeaderLocal = (ctx, header) => {
    try {
      window.localStorage.setItem(getMomentsHeaderStorageKey(ctx), JSON.stringify(header));
      return true;
    } catch {
      return false;
    }
  };

  const isMissingColumnError = (err) => {
    if (!err) return false;
    const code = String(err.code || '');
    const msg = String(err.message || '').toLowerCase();
    return code === '42703' || msg.includes('moments_title') || msg.includes('moments_subtitle') || msg.includes('schema cache');
  };

  MomentsStore.DEFAULT_HEADER = {
    title: DEFAULT_MOMENTS_TITLE,
    subtitle: DEFAULT_MOMENTS_SUBTITLE,
  };

  MomentsStore.getHeader = async () => {
    const ctx = await getCardCtx();
    if (isRemoteCard(ctx)) {
      const hasRemoteCols =
        Object.prototype.hasOwnProperty.call(ctx.profile, 'moments_title') ||
        Object.prototype.hasOwnProperty.call(ctx.profile, 'moments_subtitle');
      if (hasRemoteCols && (ctx.profile.moments_title !== null || ctx.profile.moments_subtitle !== null)) {
        return normalizeMomentsHeader({
          title: ctx.profile.moments_title,
          subtitle: ctx.profile.moments_subtitle,
        });
      }
      const local = readMomentsHeaderLocal(ctx);
      if (local) return local;
    } else {
      const local = readMomentsHeaderLocal(null);
      if (local) return local;
    }
    return { title: DEFAULT_MOMENTS_TITLE, subtitle: DEFAULT_MOMENTS_SUBTITLE };
  };

  MomentsStore.saveHeader = async ({ title, subtitle } = {}) => {
    const ctx = await getCardCtx();
    if (isRemoteCard(ctx) && !ctx.canEdit) {
      throw new Error('Sign in as the card owner to edit the section heading.');
    }

    const header = normalizeMomentsHeader({ title, subtitle });
    writeMomentsHeaderLocal(isRemoteCard(ctx) ? ctx : null, header);

    if (isRemoteCard(ctx)) {
      try {
        const nowIso = new Date().toISOString();
        const { error } = await window.AppAuth.getClient()
          .from('profiles')
          .update({
            moments_title: header.title,
            moments_subtitle: header.subtitle,
            updated_at: nowIso,
          })
          .eq('id', ctx.profile.id);

        if (error) {
          if (isMissingColumnError(error)) {
            console.warn('[MomentsStore] Optional columns moments_title/moments_subtitle not present yet; saved locally.');
            return { header, persisted: true, remoteSynced: false };
          }
          console.warn('[MomentsStore] Could not sync moments header to Supabase; kept locally.', error);
          return { header, persisted: true, remoteSynced: false };
        }

        window.AppCard.setProfilePatch({
          moments_title: header.title,
          moments_subtitle: header.subtitle,
          updated_at: nowIso,
        });
        return { header, persisted: true, remoteSynced: true };
      } catch (err) {
        console.warn('[MomentsStore] Remote moments header save failed; kept locally.', err);
        return { header, persisted: true, remoteSynced: false };
      }
    }

    return { header, persisted: true, remoteSynced: false };
  };

  // Wrap GamesStore (with defense-in-depth strict per-game field sanitization)
  const GAME_LIMIT_RULES = {
    mlbb: { ign: { max: 24 }, userId: { max: 11, digits: true }, serverId: { max: 5, digits: true } },
    roblox: { displayName: { max: 20 }, username: { max: 20, robloxUser: true } },
    codm: { ign: { max: 20 }, uid: { max: 19, digits: true } },
    valorant: { riotId: { max: 22 }, rankRegion: { max: 30 } },
    wildrift: { riotId: { max: 22 } },
    genshin: { ign: { max: 20 }, uid: { max: 10, digits: true } },
    hsr: { ign: { max: 20 }, uid: { max: 10, digits: true } },
    wuwa: { ign: { max: 20 }, uid: { max: 10, digits: true } },
    hok: { ign: { max: 20 }, playerId: { max: 18, digits: true } },
    pubgm: { ign: { max: 20 }, uid: { max: 12, digits: true } },
    freefire: { ign: { max: 20 }, uid: { max: 12, digits: true } },
    minecraft: { gamertag: { max: 16, minecraft: true } },
    steam: { persona: { max: 32 }, friendCode: { max: 10, digits: true } },
    coc: { village: { max: 20 }, playerTag: { max: 11, cocTag: true } },
    custom: { customGameName: { max: 30 }, accountName: { max: 24 }, idValue: { max: 24 } },
  };

  const sanitizeGamePayload = (record) => {
    if (!record || typeof record !== 'object') return record;
    const key = String(record.gameKey || 'custom').toLowerCase();
    const rules = GAME_LIMIT_RULES[key] || GAME_LIMIT_RULES.custom;
    const nextFields = record.fields && typeof record.fields === 'object' ? { ...record.fields } : {};

    Object.entries(rules).forEach(([fieldId, rule]) => {
      if (typeof nextFields[fieldId] !== 'string') return;
      let val = nextFields[fieldId].trim();
      if (rule.digits) val = val.replace(/\D+/g, '');
      if (rule.robloxUser) val = val.replace(/^@+/, '').replace(/[^A-Za-z0-9_]/g, '');
      if (rule.minecraft) val = val.replace(/[^A-Za-z0-9_ ]/g, '');
      if (rule.cocTag) {
        const body = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
        val = body ? `#${body}` : '';
      }
      if (rule.max && val.length > rule.max) val = val.slice(0, rule.max);
      nextFields[fieldId] = val;
    });

    const sanitized = { ...record, fields: nextFields };
    if (key === 'mlbb' && nextFields.userId) {
      const display = nextFields.serverId
        ? `${nextFields.userId} (${nextFields.serverId})`
        : nextFields.userId;
      sanitized.highlightPill = display;
      sanitized.copyValue = display;
      if (nextFields.ign) sanitized.primaryMeta = nextFields.ign;
    } else if (key === 'roblox' && nextFields.username) {
      sanitized.highlightPill = `@${nextFields.username}`;
      sanitized.copyValue = nextFields.username;
      if (nextFields.displayName) sanitized.primaryMeta = nextFields.displayName;
    } else if (key === 'coc' && nextFields.playerTag) {
      sanitized.highlightPill = nextFields.playerTag;
      sanitized.copyValue = nextFields.playerTag;
    }
    return sanitized;
  };

  const localGames = {
    getAll: GamesStore.getAll,
    add: GamesStore.add,
    update: GamesStore.update,
    remove: GamesStore.remove,
    reorder: GamesStore.reorder,
  };
  GamesStore.getAll = async (fallbackDefaults) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localGames.getAll(fallbackDefaults);
    return (ctx.gameAccounts || []).map(mapGameRow).filter(Boolean);
  };
  GamesStore.add = async (record) => {
    const cleanRecord = sanitizeGamePayload(record);
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localGames.add(cleanRecord);
    if (!ctx.canEdit) throw new Error('Sign in to add game accounts.');
    const sortOrder = (ctx.gameAccounts || []).length;
    const { data, error } = await window.AppAuth.getClient()
      .from('game_accounts')
      .insert({
        profile_id: ctx.profile.id,
        game_key: cleanRecord.gameKey || 'custom',
        game_name: cleanRecord.gameName,
        ign: cleanRecord.primaryMeta || '',
        game_id_number: cleanRecord.copyValue || '',
        extra_fields: {
          shortCode: cleanRecord.shortCode,
          fields: cleanRecord.fields || {},
          primaryMeta: cleanRecord.primaryMeta || '',
          highlightPill: cleanRecord.highlightPill || cleanRecord.copyValue || '',
          copyValue: cleanRecord.copyValue || '',
          copyLabel: cleanRecord.copyLabel || 'Copy ID',
        },
        sort_order: sortOrder,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Could not add game account.');
    ctx.gameAccounts = [...(ctx.gameAccounts || []), data];
    return { item: mapGameRow(data, sortOrder), items: ctx.gameAccounts.map(mapGameRow).filter(Boolean), persisted: true };
  };
  GamesStore.update = async (id, updates) => {
    const cleanUpdates = sanitizeGamePayload(updates);
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localGames.update(id, cleanUpdates);
    if (!ctx.canEdit) throw new Error('Sign in to update game accounts.');
    const { data, error } = await window.AppAuth.getClient()
      .from('game_accounts')
      .update({
        game_key: cleanUpdates.gameKey || 'custom',
        game_name: cleanUpdates.gameName,
        ign: cleanUpdates.primaryMeta || '',
        game_id_number: cleanUpdates.copyValue || '',
        extra_fields: {
          shortCode: cleanUpdates.shortCode,
          fields: cleanUpdates.fields || {},
          primaryMeta: cleanUpdates.primaryMeta || '',
          highlightPill: cleanUpdates.highlightPill || cleanUpdates.copyValue || '',
          copyValue: cleanUpdates.copyValue || '',
          copyLabel: cleanUpdates.copyLabel || 'Copy ID',
        },
      })
      .eq('id', id)
      .eq('profile_id', ctx.profile.id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Could not update game account.');
    ctx.gameAccounts = (ctx.gameAccounts || []).map((g) => (g.id === id ? data : g));
    return { item: mapGameRow(data, 0), items: ctx.gameAccounts.map(mapGameRow).filter(Boolean), persisted: true };
  };
  GamesStore.remove = async (id) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localGames.remove(id);
    if (!ctx.canEdit) throw new Error('Sign in to remove game accounts.');
    const { error } = await window.AppAuth.getClient()
      .from('game_accounts')
      .delete()
      .eq('id', id)
      .eq('profile_id', ctx.profile.id);
    if (error) throw new Error(error.message || 'Could not remove game account.');
    ctx.gameAccounts = (ctx.gameAccounts || []).filter((g) => g.id !== id);
    return { items: ctx.gameAccounts.map(mapGameRow).filter(Boolean), persisted: true };
  };
  GamesStore.reorder = async (orderedIds) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localGames.reorder(orderedIds);
    if (!ctx.canEdit || !Array.isArray(orderedIds)) return { items: (ctx.gameAccounts || []).map(mapGameRow).filter(Boolean), persisted: false };
    const byId = new Map((ctx.gameAccounts || []).map((g) => [g.id, g]));
    const nextRows = [];
    orderedIds.forEach((id) => {
      const found = byId.get(id);
      if (found) {
        nextRows.push(found);
        byId.delete(id);
      }
    });
    byId.forEach((rem) => nextRows.push(rem));
    const client = window.AppAuth.getClient();
    await Promise.all(
      nextRows.map((row, idx) =>
        client.from('game_accounts').update({ sort_order: idx }).eq('id', row.id).eq('profile_id', ctx.profile.id)
      )
    );
    ctx.gameAccounts = nextRows.map((r, idx) => ({ ...r, sort_order: idx }));
    return { items: ctx.gameAccounts.map(mapGameRow).filter(Boolean), persisted: true };
  };

  // Wrap StatsStore (public visit counts via safe SECURITY DEFINER RPC; follow/like stay local per-slug)
  const localStats = {
    get: StatsStore.get,
    recordVisit: StatsStore.recordVisit,
    toggleFollow: StatsStore.toggleFollow,
    toggleLike: StatsStore.toggleLike,
  };
  StatsStore.get = async () => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localStats.get();
    const toggles = readPerSlugToggle(ctx.slug);
    return {
      visits: Number(ctx.profile.visits_count) || 0,
      followers: (Number(ctx.profile.followers_count) || 0) + (toggles.hasFollowed ? 1 : 0),
      likes: (Number(ctx.profile.likes_count) || 0) + (toggles.hasLiked ? 1 : 0),
      hasFollowed: toggles.hasFollowed,
      hasLiked: toggles.hasLiked,
      lastVisitAt: null,
      updatedAt: ctx.profile.updated_at || null,
    };
  };
  StatsStore.recordVisit = async (opts = {}) => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localStats.recordVisit(opts);
    const current = await StatsStore.get();
    if (ctx.mode !== 'active' || ctx.canEdit) {
      return { stats: current, incremented: false, isCardScan: false };
    }
    let hasTestScan = false;
    let isCardScan = false;
    try {
      const params = new URLSearchParams(window.location.search);
      const src = (params.get('src') || '').toLowerCase();
      isCardScan = src === 'card' || src === 'nfc' || src === 'qr';
      hasTestScan = params.get('scan') === '1';
      if (hasTestScan) {
        isCardScan = true;
        params.delete('scan');
        const qs = params.toString();
        window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
      }
    } catch {
      // Ignore
    }
    const visitKey = getPerSlugVisitKey(ctx.slug);
    let alreadyCounted = false;
    try {
      alreadyCounted = window.sessionStorage.getItem(visitKey) === '1';
    } catch {
      alreadyCounted = false;
    }
    if (!opts.force && !hasTestScan && alreadyCounted) {
      return { stats: current, incremented: false, isCardScan };
    }
    try {
      const { data: newCount, error } = await window.AppAuth.getClient()
        .rpc('increment_card_visit', { card_slug: ctx.slug });
      if (!error && typeof newCount === 'number') {
        window.AppCard.setProfilePatch({ visits_count: newCount });
        try {
          window.sessionStorage.setItem(visitKey, '1');
        } catch {
          // Ignore
        }
        return { stats: { ...current, visits: newCount }, incremented: true, isCardScan };
      }
    } catch {
      // Fail quietly if offline
    }
    return { stats: current, incremented: false, isCardScan };
  };
  StatsStore.toggleFollow = async () => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localStats.toggleFollow();
    const toggles = readPerSlugToggle(ctx.slug);
    const next = { ...toggles, hasFollowed: !toggles.hasFollowed };
    writePerSlugToggle(ctx.slug, next);
    return StatsStore.get();
  };
  StatsStore.toggleLike = async () => {
    const ctx = await getCardCtx();
    if (!isRemoteCard(ctx)) return localStats.toggleLike();
    const toggles = readPerSlugToggle(ctx.slug);
    const next = { ...toggles, hasLiked: !toggles.hasLiked };
    writePerSlugToggle(ctx.slug, next);
    return StatsStore.get();
  };

  // Sync AudioStore owner changes to audio_preferences (keeps synchronous API intact)
  const syncAudioPrefsRemote = (patch) => {
    const ctx = window.AppCard?.state;
    if (!isRemoteCard(ctx) || !ctx.canEdit) return;
    window.AppAuth.getClient()
      .from('audio_preferences')
      .upsert(
        {
          profile_id: ctx.profile.id,
          ...patch,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'profile_id' },
      )
      .then(() => {})
      .catch(() => {});
  };
  const localSaveTrack = AudioStore.saveSelectedTrack.bind(AudioStore);
  AudioStore.saveSelectedTrack = (track) => {
    const ok = localSaveTrack(track);
    if (ok) {
      const normalized = normalizeStoredTrack(track);
      if (normalized) {
        syncAudioPrefsRemote({ default_track_json: normalized, last_source: normalized.source });
      }
    }
    return ok;
  };
  const localSaveSource = AudioStore.saveLastSource.bind(AudioStore);
  AudioStore.saveLastSource = (source) => {
    const ok = localSaveSource(source);
    if (ok) syncAudioPrefsRemote({ last_source: source });
    return ok;
  };
  const localSaveMuted = AudioStore.saveMuted.bind(AudioStore);
  AudioStore.saveMuted = (muted) => {
    const ok = localSaveMuted(muted);
    if (ok) syncAudioPrefsRemote({ muted_default: Boolean(muted) });
    return ok;
  };
  window.addEventListener('mn:card-ready', (e) => {
    const prefs = e?.detail?.audioPreferences;
    if (!prefs) return;
    if (prefs.default_track_json) {
      const normalized = normalizeStoredTrack(prefs.default_track_json);
      if (normalized) localSaveTrack(normalized);
    }
    if (prefs.last_source && ALLOWED_AUDIO_SOURCES.has(prefs.last_source)) {
      localSaveSource(prefs.last_source);
    }
    if (typeof prefs.muted_default === 'boolean') {
      localSaveMuted(prefs.muted_default);
    }
  });

  /* ========================================================================
     Business Profile Mode Adapter (window.BusinessStore — v2.41 + v2.41.1)
     Persists inside profiles.business_meta JSONB with localStorage fallback.
     ======================================================================== */
  const BUSINESS_STORAGE_KEY = 'mn_business_meta_v1';
  const DEFAULT_SERVICES_TITLE = 'Signature Menu & Services';
  const VALID_PAYMENT_PROVIDERS = new Set([
    'gcash', 'maya', 'bpi', 'bdo', 'unionbank', 'gotyme', 'seabank', 'metrobank', 'paypal', 'custom',
  ]);
  const VALID_CREDENTIAL_TYPES = new Set(['license', 'award', 'education']);
  const MAX_LOGO_BYTES = 3 * 1024 * 1024;
  const MAX_PDF_BYTES = 5 * 1024 * 1024;

  const inferPaymentProvider = (rawMethod) => {
    const m = String(rawMethod || '').toLowerCase();
    if (m.includes('gcash')) return 'gcash';
    if (m.includes('maya') || m.includes('paymaya')) return 'maya';
    if (m.includes('bpi')) return 'bpi';
    if (m.includes('bdo')) return 'bdo';
    if (m.includes('union')) return 'unionbank';
    if (m.includes('gotyme') || m.includes('tyme')) return 'gotyme';
    if (m.includes('sea') || m.includes('mari')) return 'seabank';
    if (m.includes('metro')) return 'metrobank';
    if (m.includes('paypal')) return 'paypal';
    return 'custom';
  };

  const STARTER_BUSINESS_META = {
    businessName: 'Migs & Nica Reyes',
    companyName: 'Kape & Co. Studio',
    companyLogoUrl: '',
    roleSubtitle: 'Founders & Head Roasters',
    tagline: 'Your daily dose of happiness, one cup at a time.',
    bio: 'Over 8 years crafting small-batch single-origin roasts, mobile espresso bars, and warm café experiences across Metro Manila and beyond.',
    mission: 'Serving thoughtfully roasted specialty coffee with warmth, consistency, and honest hospitality.',
    brochureTitle: 'Company Profile & Brochure.pdf',
    brochureUrl: '',
    brochureSizeLabel: 'PDF',
    category: 'Coffee Shop & Café',
    openStatus: 'Open Now · Until 10 PM',
    location: 'Quezon City, Philippines',
    address: 'Quezon City, Philippines',
    hours: 'Mon – Sun · 8:00 AM – 10:00 PM',
    storeHours: 'Mon – Sun · 8:00 AM – 10:00 PM',
    contactNumbers: [
      { id: 'tel-1', label: 'Mobile · Main Line', number: '+63 917 555 0148' },
    ],
    phone: '+63 917 555 0148',
    email: 'hello@kapeco.ph',
    bookingUrl: 'https://m.me/61596858306428',
    mapsUrl: 'https://maps.google.com/?q=Quezon+City+Metro+Manila',
    website: '',
    websiteUrl: '',
    credentials: [
      {
        id: 'cred-1',
        type: 'license',
        title: 'SCA Certified Barista & Roaster',
        issuerOrDetail: 'Specialty Coffee Association',
        year: '2024',
      },
      {
        id: 'cred-2',
        type: 'award',
        title: 'Top Neighborhood Café Award',
        issuerOrDetail: 'Metro Manila Coffee Guide',
        year: '2026',
      },
      {
        id: 'cred-3',
        type: 'education',
        title: 'Food Safety & Hygiene Certified',
        issuerOrDetail: 'QCHD Accredited Program',
        year: '',
      },
    ],
    reviewsRating: '4.9',
    reviewsCountLabel: '120+ Reviews',
    reviewsExternalLabel: 'Google Reviews',
    reviewsExternalUrl: 'https://maps.google.com/?q=Quezon+City+Metro+Manila',
    testimonials: [
      {
        id: 'rev-1',
        author: 'Arch. David Santos',
        role: 'Event Client · Makati',
        rating: 5,
        quote: 'Seamless mobile coffee bar setup and genuinely memorable Spanish lattes. Every guest kept asking for a second cup.',
      },
      {
        id: 'rev-2',
        author: 'Claire Mendoza',
        role: 'Studio Manager · QC',
        rating: 5,
        quote: 'Reliable wholesale bean deliveries every Monday and super responsive customer care. Easily our favorite local roaster.',
      },
    ],
    servicesTitle: DEFAULT_SERVICES_TITLE,
    services: [
      {
        id: 'svc-1',
        name: 'Coffee Cart Catering',
        price: '₱6,500+',
        description: 'Mobile espresso bar for weddings, birthdays & corporate events',
        category: 'Events',
        badge: 'Popular',
        imageUrl: '',
      },
      {
        id: 'svc-2',
        name: 'Iced Spanish Latte',
        price: '₱160',
        description: 'Signature house espresso balanced with silky sweetened milk',
        category: 'Drinks',
        badge: 'Best Seller',
        imageUrl: '',
      },
      {
        id: 'svc-3',
        name: 'Wholesale Roasted Beans',
        price: '₱850 / kg',
        description: 'Freshly roasted single-origin & house espresso blends',
        category: 'Products',
        badge: '',
        imageUrl: '',
      },
    ],
    paymentAccounts: [
      {
        id: 'pay-1',
        provider: 'gcash',
        customLabel: '',
        accountName: 'Kape & Co. Studio',
        accountNumber: '+63 917 555 0148',
        note: 'Main store account',
        qrUrl: '',
      },
      {
        id: 'pay-2',
        provider: 'maya',
        customLabel: '',
        accountName: 'Kape & Co. Studio',
        accountNumber: '+63 917 555 0148',
        note: 'Instant wallet transfer',
        qrUrl: '',
      },
      {
        id: 'pay-3',
        provider: 'bpi',
        customLabel: '',
        accountName: 'Kape & Co. Studio',
        accountNumber: '1234 5678 90',
        note: 'Send deposit slip after transfer',
        qrUrl: '',
      },
    ],
    payments: [],
    paymentQrUrl: '',
    qrImageUrl: '',
  };

  const EMPTY_REMOTE_BUSINESS_META = {
    businessName: '',
    companyName: '',
    companyLogoUrl: '',
    roleSubtitle: '',
    tagline: '',
    bio: '',
    mission: '',
    brochureTitle: '',
    brochureUrl: '',
    brochureSizeLabel: '',
    category: '',
    openStatus: '',
    location: '',
    address: '',
    hours: '',
    storeHours: '',
    contactNumbers: [],
    phone: '',
    email: '',
    bookingUrl: '',
    mapsUrl: '',
    website: '',
    websiteUrl: '',
    credentials: [],
    reviewsRating: '',
    reviewsCountLabel: '',
    reviewsExternalLabel: '',
    reviewsExternalUrl: '',
    testimonials: [],
    servicesTitle: DEFAULT_SERVICES_TITLE,
    services: [],
    paymentAccounts: [],
    payments: [],
    paymentQrUrl: '',
    qrImageUrl: '',
  };

  const clampStr = (val, max) => (typeof val === 'string' ? val.trim().slice(0, max) : '');

  const sanitizeBusinessUrl = (raw, { allowContact = true } = {}) => {
    const val = typeof raw === 'string' ? raw.trim().slice(0, 500) : '';
    if (!val) return '';
    if (/[\u0000-\u001F\u007F]/.test(val)) return '';
    try {
      const parsed = new URL(val);
      const proto = parsed.protocol.toLowerCase();
      if (proto === 'https:' || proto === 'http:') return parsed.href;
      if (allowContact && (proto === 'mailto:' || proto === 'tel:')) return val;
      return '';
    } catch {
      return '';
    }
  };

  const sanitizeQrImageUrl = (raw) => {
    const val = typeof raw === 'string' ? raw.trim() : '';
    if (!val) return '';
    if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(val) && val.length <= 2_000_000) {
      return val;
    }
    return sanitizeBusinessUrl(val, { allowContact: false });
  };

  const makeItemId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const normalizeServiceItem = (raw, idx) => {
    if (!raw || typeof raw !== 'object') return null;
    const name = clampStr(raw.name, 60);
    const price = clampStr(raw.price, 28);
    if (!name || !price) return null;
    return {
      id: clampStr(raw.id, 48) || `svc-${idx + 1}`,
      name,
      price,
      description: clampStr(raw.description, 140),
      category: clampStr(raw.category, 24),
      badge: clampStr(raw.badge, 18),
      imageUrl: sanitizeQrImageUrl(raw.imageUrl),
    };
  };

  const normalizePaymentAccount = (raw, idx) => {
    if (!raw || typeof raw !== 'object') return null;
    const rawProvider = clampStr(raw.provider, 24).toLowerCase();
    const legacyMethod = clampStr(raw.method, 28);
    const provider = VALID_PAYMENT_PROVIDERS.has(rawProvider)
      ? rawProvider
      : inferPaymentProvider(legacyMethod || rawProvider);
    const customLabel = clampStr(raw.customLabel, 28) || (provider === 'custom' ? legacyMethod : '');
    const accountNumber = clampStr(raw.accountNumber, 48);
    const accountName = clampStr(raw.accountName, 60);
    const qrUrl = sanitizeQrImageUrl(raw.qrUrl);
    if (!accountNumber && !qrUrl) return null;
    return {
      id: clampStr(raw.id, 48) || `pay-${idx + 1}`,
      provider,
      customLabel,
      accountName,
      accountNumber,
      note: clampStr(raw.note ?? raw.notes, 120),
      qrUrl,
    };
  };

  const normalizeContactNumber = (raw, idx) => {
    if (!raw || typeof raw !== 'object') return null;
    const number = clampStr(raw.number, 28);
    if (!number) return null;
    return {
      id: clampStr(raw.id, 48) || `tel-${idx + 1}`,
      label: clampStr(raw.label, 32) || (idx === 0 ? 'Mobile · Main Line' : 'Phone'),
      number,
    };
  };

  const normalizeCredentialItem = (raw, idx) => {
    if (!raw || typeof raw !== 'object') return null;
    const title = clampStr(raw.title, 70);
    if (!title) return null;
    const rawType = clampStr(raw.type, 16).toLowerCase();
    const type = VALID_CREDENTIAL_TYPES.has(rawType) ? rawType : 'license';
    return {
      id: clampStr(raw.id, 48) || `cred-${idx + 1}`,
      type,
      title,
      issuerOrDetail: clampStr(raw.issuerOrDetail, 80),
      year: clampStr(raw.year, 16),
    };
  };

  const normalizeTestimonialItem = (raw, idx) => {
    if (!raw || typeof raw !== 'object') return null;
    const author = clampStr(raw.author, 50);
    const quote = clampStr(raw.quote, 240);
    if (!author || !quote) return null;
    const parsedRating = Number.parseInt(String(raw.rating ?? 5), 10);
    const rating = Number.isFinite(parsedRating) ? Math.max(1, Math.min(5, parsedRating)) : 5;
    return {
      id: clampStr(raw.id, 48) || `rev-${idx + 1}`,
      author,
      role: clampStr(raw.role, 60),
      rating,
      quote,
    };
  };

  const formatFileSizeLabel = (bytes) => {
    const num = Number(bytes) || 0;
    if (num >= 1024 * 1024) {
      return `${(num / (1024 * 1024)).toFixed(1)} MB`;
    }
    return `${Math.max(1, Math.round(num / 1024))} KB`;
  };

  const normalizeBusinessMeta = (raw, { isRemote = false } = {}) => {
    const base = isRemote ? EMPTY_REMOTE_BUSINESS_META : STARTER_BUSINESS_META;
    const src = raw && typeof raw === 'object' ? raw : {};

    const servicesTitle = clampStr(src.servicesTitle, 40) || DEFAULT_SERVICES_TITLE;
    const services = Array.isArray(src.services)
      ? src.services.map(normalizeServiceItem).filter(Boolean).slice(0, 24)
      : (isRemote ? [] : base.services.map((s) => ({ ...s })));

    const credentials = Array.isArray(src.credentials)
      ? src.credentials.map(normalizeCredentialItem).filter(Boolean).slice(0, 12)
      : (isRemote ? [] : base.credentials.map((c) => ({ ...c })));

    const testimonials = Array.isArray(src.testimonials)
      ? src.testimonials.map(normalizeTestimonialItem).filter(Boolean).slice(0, 10)
      : (isRemote ? [] : base.testimonials.map((t) => ({ ...t })));

    const rawAccountList = Array.isArray(src.paymentAccounts)
      ? src.paymentAccounts
      : (Array.isArray(src.payments) ? src.payments : null);

    let paymentAccounts = rawAccountList
      ? rawAccountList.map(normalizePaymentAccount).filter(Boolean).slice(0, 10)
      : (isRemote ? [] : base.paymentAccounts.map((p) => ({ ...p })));

    // Legacy v2.41 QR fallback: preserve top-level paymentQrUrl / qrImageUrl on account[0]
    const legacyQr = sanitizeQrImageUrl(src.paymentQrUrl || src.qrImageUrl || '');
    if (legacyQr && paymentAccounts.length > 0 && !paymentAccounts[0].qrUrl) {
      paymentAccounts = paymentAccounts.map((acc, idx) => (idx === 0 ? { ...acc, qrUrl: legacyQr } : acc));
    }

    // Contact numbers[] with automatic synthesis from legacy `phone` & mirror back
    const hasExplicitContacts = Array.isArray(src.contactNumbers);
    const hasExplicitPhone = Object.prototype.hasOwnProperty.call(src, 'phone');
    const legacyPhone = hasExplicitPhone ? clampStr(src.phone, 28) : base.phone;
    let contactNumbers = hasExplicitContacts
      ? src.contactNumbers.map(normalizeContactNumber).filter(Boolean).slice(0, 5)
      : (isRemote || hasExplicitPhone ? [] : base.contactNumbers.map((c) => ({ ...c })));
    if (contactNumbers.length === 0 && !hasExplicitContacts && legacyPhone) {
      contactNumbers = [{ id: 'tel-primary', label: 'Mobile · Main Line', number: legacyPhone }];
    }
    const syncedPhone = contactNumbers[0]?.number || (hasExplicitContacts ? '' : legacyPhone);

    const hasAddr = Object.prototype.hasOwnProperty.call(src, 'address');
    const hasLoc = Object.prototype.hasOwnProperty.call(src, 'location');
    const location = hasAddr ? clampStr(src.address, 80) : (hasLoc ? clampStr(src.location, 80) : base.location);

    const hasStoreHrs = Object.prototype.hasOwnProperty.call(src, 'storeHours');
    const hasHrs = Object.prototype.hasOwnProperty.call(src, 'hours');
    const hours = hasStoreHrs ? clampStr(src.storeHours, 60) : (hasHrs ? clampStr(src.hours, 60) : base.hours);

    const hasWebUrl = Object.prototype.hasOwnProperty.call(src, 'websiteUrl');
    const hasWeb = Object.prototype.hasOwnProperty.call(src, 'website');
    const website = hasWebUrl
      ? sanitizeBusinessUrl(src.websiteUrl, { allowContact: false })
      : (hasWeb ? sanitizeBusinessUrl(src.website, { allowContact: false }) : base.website);

    return {
      businessName: Object.prototype.hasOwnProperty.call(src, 'businessName') ? clampStr(src.businessName, 60) : base.businessName,
      companyName: Object.prototype.hasOwnProperty.call(src, 'companyName') ? clampStr(src.companyName, 60) : base.companyName,
      companyLogoUrl: Object.prototype.hasOwnProperty.call(src, 'companyLogoUrl') ? sanitizeQrImageUrl(src.companyLogoUrl) : base.companyLogoUrl,
      roleSubtitle: Object.prototype.hasOwnProperty.call(src, 'roleSubtitle') ? clampStr(src.roleSubtitle, 60) : base.roleSubtitle,
      tagline: Object.prototype.hasOwnProperty.call(src, 'tagline') ? clampStr(src.tagline, 90) : base.tagline,
      bio: Object.prototype.hasOwnProperty.call(src, 'bio') ? clampStr(src.bio, 340) : base.bio,
      mission: Object.prototype.hasOwnProperty.call(src, 'mission') ? clampStr(src.mission, 200) : base.mission,
      brochureTitle: Object.prototype.hasOwnProperty.call(src, 'brochureTitle') ? clampStr(src.brochureTitle, 60) : base.brochureTitle,
      brochureUrl: Object.prototype.hasOwnProperty.call(src, 'brochureUrl')
        ? sanitizeBusinessUrl(src.brochureUrl, { allowContact: true })
        : base.brochureUrl,
      brochureSizeLabel: Object.prototype.hasOwnProperty.call(src, 'brochureSizeLabel') ? clampStr(src.brochureSizeLabel, 20) : base.brochureSizeLabel,
      category: Object.prototype.hasOwnProperty.call(src, 'category') ? clampStr(src.category, 36) : base.category,
      openStatus: Object.prototype.hasOwnProperty.call(src, 'openStatus') ? clampStr(src.openStatus, 40) : base.openStatus,
      location,
      address: location,
      hours,
      storeHours: hours,
      contactNumbers,
      phone: syncedPhone,
      email: Object.prototype.hasOwnProperty.call(src, 'email') ? clampStr(src.email, 80) : base.email,
      bookingUrl: Object.prototype.hasOwnProperty.call(src, 'bookingUrl')
        ? sanitizeBusinessUrl(src.bookingUrl, { allowContact: true })
        : base.bookingUrl,
      mapsUrl: Object.prototype.hasOwnProperty.call(src, 'mapsUrl')
        ? sanitizeBusinessUrl(src.mapsUrl, { allowContact: false })
        : base.mapsUrl,
      website,
      websiteUrl: website,
      credentials,
      reviewsRating: Object.prototype.hasOwnProperty.call(src, 'reviewsRating') ? clampStr(src.reviewsRating, 10) : base.reviewsRating,
      reviewsCountLabel: Object.prototype.hasOwnProperty.call(src, 'reviewsCountLabel') ? clampStr(src.reviewsCountLabel, 28) : base.reviewsCountLabel,
      reviewsExternalLabel: Object.prototype.hasOwnProperty.call(src, 'reviewsExternalLabel') ? clampStr(src.reviewsExternalLabel, 28) : base.reviewsExternalLabel,
      reviewsExternalUrl: Object.prototype.hasOwnProperty.call(src, 'reviewsExternalUrl')
        ? sanitizeBusinessUrl(src.reviewsExternalUrl, { allowContact: true })
        : base.reviewsExternalUrl,
      testimonials,
      servicesTitle,
      services,
      paymentAccounts,
      // Keep legacy keys cleanly synchronized/emptied to prevent stale resurrection
      payments: [],
      paymentQrUrl: paymentAccounts[0]?.qrUrl || legacyQr || '',
      qrImageUrl: paymentAccounts[0]?.qrUrl || legacyQr || '',
    };
  };

  const getBusinessStorageKey = (ctx) => {
    if (ctx?.isSupabaseMode && ctx.slug) {
      return `${BUSINESS_STORAGE_KEY}_${ctx.slug}`;
    }
    return BUSINESS_STORAGE_KEY;
  };

  const readBusinessLocal = (ctx, isRemote) => {
    try {
      const raw = window.localStorage.getItem(getBusinessStorageKey(ctx));
      if (!raw) return null;
      return normalizeBusinessMeta(JSON.parse(raw), { isRemote });
    } catch {
      return null;
    }
  };

  const writeBusinessLocal = (ctx, meta) => {
    try {
      window.localStorage.setItem(getBusinessStorageKey(ctx), JSON.stringify(meta));
      return true;
    } catch {
      return false;
    }
  };

  const isMissingBusinessColError = (err) => {
    if (!err) return false;
    const code = String(err.code || '');
    const msg = String(err.message || '').toLowerCase();
    return code === '42703' || msg.includes('business_meta') || msg.includes('profile_type') || msg.includes('schema cache');
  };

  const getQueryProfileType = () => {
    try {
      const raw = (new URLSearchParams(window.location.search).get('type') || '').trim().toLowerCase();
      return raw === 'business' ? 'business' : raw === 'personal' ? 'personal' : '';
    } catch {
      return '';
    }
  };

  const BusinessStore = {
    DEFAULT_SERVICES_TITLE,
    sanitizeUrl: sanitizeBusinessUrl,
    makeId: makeItemId,
    getProfileType: (ctxArg) => {
      const ctx = ctxArg || window.AppCard?.state;
      if (ctx?.isSupabaseMode && ctx.profile) {
        return ctx.profile.profile_type === 'business' ? 'business' : 'personal';
      }
      return getQueryProfileType() === 'business' ? 'business' : 'personal';
    },
    get: async () => {
      const ctx = await getCardCtx();
      if (isRemoteCard(ctx)) {
        const hasCol = Object.prototype.hasOwnProperty.call(ctx.profile, 'business_meta');
        if (hasCol && ctx.profile.business_meta && typeof ctx.profile.business_meta === 'object' && Object.keys(ctx.profile.business_meta).length > 0) {
          return normalizeBusinessMeta(ctx.profile.business_meta, { isRemote: true });
        }
        const local = readBusinessLocal(ctx, true);
        if (local) return local;
        return normalizeBusinessMeta({}, { isRemote: true });
      }
      const local = readBusinessLocal(null, false);
      if (local) return local;
      return normalizeBusinessMeta(STARTER_BUSINESS_META, { isRemote: false });
    },
    save: async (patch = {}) => {
      const ctx = await getCardCtx();
      const remote = isRemoteCard(ctx);
      if (remote && !ctx.canEdit) {
        throw new Error('Sign in as the card owner to edit business details.');
      }

      const current = await BusinessStore.get();
      const merged = { ...current, ...(patch && typeof patch === 'object' ? patch : {}) };
      const normalized = normalizeBusinessMeta(merged, { isRemote: remote });

      writeBusinessLocal(remote ? ctx : null, normalized);

      let remoteSynced = false;
      if (remote) {
        try {
          const nowIso = new Date().toISOString();
          const existingMeta = ctx.profile?.business_meta && typeof ctx.profile.business_meta === 'object'
            ? ctx.profile.business_meta
            : null;
          const payloadMeta = existingMeta && existingMeta.personalMeta
            ? { ...normalized, personalMeta: existingMeta.personalMeta }
            : normalized;
          const { error } = await window.AppAuth.getClient()
            .from('profiles')
            .update({
              business_meta: payloadMeta,
              updated_at: nowIso,
            })
            .eq('id', ctx.profile.id);

          if (error) {
            if (isMissingBusinessColError(error)) {
              console.warn('[BusinessStore] Column business_meta not found yet (run 002_business_mode.sql); saved locally.');
            } else {
              console.warn('[BusinessStore] Could not sync business_meta to Supabase; kept locally.', error);
            }
          } else {
            window.AppCard.setProfilePatch({
              business_meta: payloadMeta,
              updated_at: nowIso,
            });
            remoteSynced = true;
          }
        } catch (err) {
          console.warn('[BusinessStore] Remote save failed; kept locally.', err);
        }
      }

      try {
        window.dispatchEvent(new CustomEvent('mn:business-updated', { detail: normalized }));
      } catch {
        // Ignore
      }

      return { data: normalized, persisted: true, remoteSynced };
    },
    uploadCompanyLogo: async (file) => {
      if (!file || !/^image\/(png|jpeg|webp)$/i.test(file.type)) {
        throw new Error('Please choose a PNG, WebP, or JPG logo image.');
      }
      if (file.size > MAX_LOGO_BYTES) {
        throw new Error('Logo image must be 3 MB or smaller.');
      }
      const processed = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read logo image.'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Invalid logo image file.'));
          img.onload = () => {
            const srcW = img.naturalWidth || img.width;
            const srcH = img.naturalHeight || img.height;
            if (!srcW || !srcH) {
              reject(new Error('Empty image dimensions.'));
              return;
            }
            const scale = Math.min(1, 256 / Math.max(srcW, srcH));
            const w = Math.max(1, Math.round(srcW * scale));
            const h = Math.max(1, Math.round(srcH * scale));
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx2d = canvas.getContext('2d');
            if (!ctx2d) {
              reject(new Error('Canvas unavailable.'));
              return;
            }
            // Keep alpha channel transparent (no background fill)
            ctx2d.clearRect(0, 0, w, h);
            ctx2d.drawImage(img, 0, 0, w, h);
            try {
              const dataUrl = canvas.toDataURL('image/png');
              canvas.toBlob((blob) => resolve({ dataUrl, blob }), 'image/png');
            } catch (err) {
              reject(err);
            }
          };
          img.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      });

      const ctx = await getCardCtx();
      if (isRemoteCard(ctx) && ctx.canEdit && ctx.profile?.id && processed.blob) {
        try {
          const client = window.AppAuth?.getClient?.();
          if (client?.storage) {
            const path = `${ctx.profile.id}/biz-logo-${Date.now()}.png`;
            const { error } = await client.storage.from('mn-media').upload(path, processed.blob, {
              contentType: 'image/png',
              upsert: true,
              cacheControl: '31536000',
            });
            if (!error) {
              const { data } = client.storage.from('mn-media').getPublicUrl(path);
              if (data?.publicUrl) return data.publicUrl;
            }
          }
        } catch {
          // Graceful fallback to transparent PNG data URL below
        }
      }
      return processed.dataUrl;
    },
    uploadBrochurePdf: async (file) => {
      if (!file) throw new Error('Please choose a PDF file.');
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
      if (!isPdf) {
        throw new Error('Only PDF files (.pdf) are supported.');
      }
      if (file.size > MAX_PDF_BYTES) {
        throw new Error('PDF file exceeds the 5 MB limit. Paste an external Google Drive or website link instead.');
      }
      const sizeLabel = formatFileSizeLabel(file.size);
      const title = clampStr(file.name || 'Company Profile.pdf', 60);
      const ctx = await getCardCtx();

      if (isRemoteCard(ctx) && ctx.canEdit && ctx.profile?.id) {
        try {
          const client = window.AppAuth?.getClient?.();
          if (client?.storage) {
            const path = `${ctx.profile.id}/brochure-${Date.now()}.pdf`;
            const { error } = await client.storage.from('mn-media').upload(path, file, {
              contentType: 'application/pdf',
              upsert: true,
            });
            if (!error) {
              const { data } = client.storage.from('mn-media').getPublicUrl(path);
              if (data?.publicUrl) {
                return { url: data.publicUrl, sizeLabel, title, uploaded: true };
              }
            }
            return {
              url: '',
              sizeLabel,
              title,
              uploaded: false,
              fallbackMessage: 'Your Storage bucket rejected PDF uploads. Paste a Google Drive, Canva, or website PDF link below instead.',
            };
          }
        } catch {
          return {
            url: '',
            sizeLabel,
            title,
            uploaded: false,
            fallbackMessage: 'Could not upload PDF right now. Paste a Google Drive, Canva, or website PDF link below instead.',
          };
        }
      }

      return {
        url: '',
        sizeLabel,
        title,
        uploaded: false,
        fallbackMessage: 'Local preview mode cannot store multi-MB PDFs in browser storage. Paste an external PDF link (Google Drive, Canva, or website URL) below.',
      };
    },
  };

  /* ========================================================================
     Personal Profile Interactive Suite Adapter (window.PersonalMetaStore — v2.44)
     Persists inside profiles.business_meta.personalMeta JSONB (zero SQL
     migrations) with automatic scoped localStorage fallback.
     ======================================================================== */
  const PERSONAL_META_STORAGE_KEY = 'profile_personal_meta_v1';
  const MAX_PERSONAL_QR_BYTES = 4 * 1024 * 1024;

  const DEFAULT_PERSONAL_META = {
    liveMood: { emoji: '', text: '' },
    bioChips: [],
    visibility: {
      flowNote: true,
      memoryBook: true,
      moments: true,
      games: true,
      quickPay: false,
      saveContact: false,
    },
    contact: { phone: '', email: '' },
    quickPay: {
      gcash: { accountName: '', accountNumber: '', qrUrl: '' },
      maya: { accountName: '', accountNumber: '', qrUrl: '' },
    },
    updatedAt: null,
  };

  const normalizeQuickPayProvider = (raw) => {
    const src = raw && typeof raw === 'object' ? raw : {};
    return {
      accountName: clampStr(src.accountName, 50),
      accountNumber: clampStr(src.accountNumber, 24),
      qrUrl: sanitizeQrImageUrl(src.qrUrl),
    };
  };

  const normalizePersonalMeta = (raw) => {
    const src = raw && typeof raw === 'object' ? raw : {};
    const moodSrc = src.liveMood && typeof src.liveMood === 'object' ? src.liveMood : {};
    const visSrc = src.visibility && typeof src.visibility === 'object' ? src.visibility : {};
    const conSrc = src.contact && typeof src.contact === 'object' ? src.contact : {};
    const qpSrc = src.quickPay && typeof src.quickPay === 'object' ? src.quickPay : {};

    const seenChips = new Set();
    const bioChips = [];
    if (Array.isArray(src.bioChips)) {
      src.bioChips.forEach((chip) => {
        if (bioChips.length >= 3) return;
        const clean = clampStr(chip, 18);
        if (!clean) return;
        const key = clean.toLowerCase();
        if (seenChips.has(key)) return;
        seenChips.add(key);
        bioChips.push(clean);
      });
    }

    const visBool = (key, fallback) => (typeof visSrc[key] === 'boolean' ? visSrc[key] : fallback);

    return {
      liveMood: {
        emoji: clampStr(moodSrc.emoji, 8),
        text: clampStr(moodSrc.text, 24),
      },
      bioChips,
      visibility: {
        flowNote: visBool('flowNote', true),
        memoryBook: visBool('memoryBook', true),
        moments: visBool('moments', true),
        games: visBool('games', true),
        quickPay: visBool('quickPay', false),
        saveContact: visBool('saveContact', false),
      },
      contact: {
        phone: clampStr(conSrc.phone, 24),
        email: clampStr(conSrc.email, 80).replace(/[\r\n]/g, ''),
      },
      quickPay: {
        gcash: normalizeQuickPayProvider(qpSrc.gcash),
        maya: normalizeQuickPayProvider(qpSrc.maya),
      },
      updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : null,
    };
  };

  const getPersonalMetaStorageKey = (ctx) => {
    if (ctx?.isSupabaseMode) {
      const scope = ctx.slug || ctx.profile?.id;
      if (scope) return `${PERSONAL_META_STORAGE_KEY}_${scope}`;
    }
    return PERSONAL_META_STORAGE_KEY;
  };

  const readPersonalMetaLocal = (ctx) => {
    try {
      const raw = window.localStorage.getItem(getPersonalMetaStorageKey(ctx));
      if (!raw) return null;
      return normalizePersonalMeta(JSON.parse(raw));
    } catch {
      return null;
    }
  };

  const writePersonalMetaLocal = (ctx, meta) => {
    try {
      window.localStorage.setItem(getPersonalMetaStorageKey(ctx), JSON.stringify(meta));
      return true;
    } catch {
      return false;
    }
  };

  const PersonalMetaStore = {
    getDefaults: () => normalizePersonalMeta(DEFAULT_PERSONAL_META),
    get: async () => {
      const ctx = await getCardCtx();
      if (isRemoteCard(ctx)) {
        const remoteMeta = ctx.profile?.business_meta?.personalMeta;
        if (remoteMeta && typeof remoteMeta === 'object') {
          return normalizePersonalMeta(remoteMeta);
        }
        const local = readPersonalMetaLocal(ctx);
        if (local) return local;
        return normalizePersonalMeta(DEFAULT_PERSONAL_META);
      }
      return readPersonalMetaLocal(null) || normalizePersonalMeta(DEFAULT_PERSONAL_META);
    },
    save: async (nextMeta = {}) => {
      const ctx = await getCardCtx();
      const remote = isRemoteCard(ctx);
      if (remote && !ctx.canEdit) {
        throw new Error('Sign in as the card owner to update profile extras.');
      }

      const current = await PersonalMetaStore.get();
      const merged = {
        ...current,
        ...(nextMeta && typeof nextMeta === 'object' ? nextMeta : {}),
        liveMood: {
          ...current.liveMood,
          ...(nextMeta?.liveMood && typeof nextMeta.liveMood === 'object' ? nextMeta.liveMood : {}),
        },
        visibility: {
          ...current.visibility,
          ...(nextMeta?.visibility && typeof nextMeta.visibility === 'object' ? nextMeta.visibility : {}),
        },
        contact: {
          ...current.contact,
          ...(nextMeta?.contact && typeof nextMeta.contact === 'object' ? nextMeta.contact : {}),
        },
        quickPay: {
          gcash: {
            ...current.quickPay.gcash,
            ...(nextMeta?.quickPay?.gcash && typeof nextMeta.quickPay.gcash === 'object' ? nextMeta.quickPay.gcash : {}),
          },
          maya: {
            ...current.quickPay.maya,
            ...(nextMeta?.quickPay?.maya && typeof nextMeta.quickPay.maya === 'object' ? nextMeta.quickPay.maya : {}),
          },
        },
        updatedAt: new Date().toISOString(),
      };

      const sanitized = normalizePersonalMeta(merged);
      const localPersisted = writePersonalMetaLocal(remote ? ctx : null, sanitized);

      let remoteSynced = false;
      if (remote) {
        try {
          const existingBizMeta = ctx.profile?.business_meta && typeof ctx.profile.business_meta === 'object'
            ? ctx.profile.business_meta
            : {};
          const nextBizMeta = { ...existingBizMeta, personalMeta: sanitized };
          const { error } = await window.AppAuth.getClient()
            .from('profiles')
            .update({
              business_meta: nextBizMeta,
              updated_at: sanitized.updatedAt,
            })
            .eq('id', ctx.profile.id);

          if (error) {
            if (isMissingBusinessColError(error)) {
              console.warn('[PersonalMetaStore] Column business_meta unavailable; saved locally.');
            } else {
              console.warn('[PersonalMetaStore] Remote sync failed; kept locally.', error);
            }
          } else {
            window.AppCard.setProfilePatch({
              business_meta: nextBizMeta,
              updated_at: sanitized.updatedAt,
            });
            remoteSynced = true;
          }
        } catch (err) {
          console.warn('[PersonalMetaStore] Remote save error; kept locally.', err);
        }
      }

      try {
        window.dispatchEvent(new CustomEvent('mn:personal-meta-updated', { detail: sanitized }));
      } catch {
        // Ignore
      }

      return { data: sanitized, persisted: localPersisted || remoteSynced, remoteSynced };
    },
    uploadQuickPayQr: async (providerRaw, file) => {
      const provider = providerRaw === 'maya' ? 'maya' : 'gcash';
      if (!file || !/^image\/(png|jpeg|webp)$/i.test(file.type)) {
        throw new Error('Please choose a PNG, JPG, or WebP QR image.');
      }
      if (file.size > MAX_PERSONAL_QR_BYTES) {
        throw new Error('QR image must be 4 MB or smaller.');
      }

      const processed = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read QR image.'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Invalid QR image file.'));
          img.onload = () => {
            const srcW = img.naturalWidth || img.width;
            const srcH = img.naturalHeight || img.height;
            if (!srcW || !srcH) {
              reject(new Error('Empty image dimensions.'));
              return;
            }
            const scale = Math.min(1, 640 / Math.max(srcW, srcH));
            const w = Math.max(1, Math.round(srcW * scale));
            const h = Math.max(1, Math.round(srcH * scale));
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx2d = canvas.getContext('2d');
            if (!ctx2d) {
              reject(new Error('Canvas unavailable.'));
              return;
            }
            ctx2d.fillStyle = '#FFFFFF';
            ctx2d.fillRect(0, 0, w, h);
            ctx2d.drawImage(img, 0, 0, w, h);
            try {
              const dataUrl = canvas.toDataURL('image/png');
              canvas.toBlob((blob) => resolve({ dataUrl, blob }), 'image/png');
            } catch (err) {
              reject(err);
            }
          };
          img.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      });

      const ctx = await getCardCtx();
      if (isRemoteCard(ctx) && ctx.canEdit && ctx.profile?.id && processed.blob) {
        try {
          const client = window.AppAuth?.getClient?.();
          if (client?.storage) {
            const path = `${ctx.profile.id}/personal-qr-${provider}-${Date.now()}.png`;
            const { error } = await client.storage.from('mn-media').upload(path, processed.blob, {
              contentType: 'image/png',
              upsert: true,
              cacheControl: '31536000',
            });
            if (!error) {
              const { data } = client.storage.from('mn-media').getPublicUrl(path);
              if (data?.publicUrl) return data.publicUrl;
            }
          }
        } catch {
          // Graceful fallback to PNG data URL
        }
      }
      return processed.dataUrl;
    },
  };

  window.BannerStore = BannerStore;
  window.NotebookStore = NotebookStore;
  window.ThemeStore = ThemeStore;
  window.MomentsStore = MomentsStore;
  window.ProfileStore = ProfileStore;
  window.SocialsStore = SocialsStore;
  window.AudioStore = AudioStore;
  window.StatsStore = StatsStore;
  window.GamesStore = GamesStore;
  window.BusinessStore = BusinessStore;
  window.PersonalMetaStore = PersonalMetaStore;
})();
