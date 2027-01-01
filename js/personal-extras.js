/**
 * M&N Card — Personal Profile Interactive Suite (v2.44)
 * Strictly scoped to Personal Profile Mode (body[data-profile-type !== "business"]).
 * Features:
 * - Floating Live Mood pill + Bio Micro-Chips (max 3) + Hero Action Bar
 * - Standards-compliant Pure-JS QR Code Encoder (Byte Mode, ECC-M, Versions 1–8)
 * - #personal-share-modal (razor-sharp <canvas> QR, Copy Link, Web Share, PNG Pass export)
 * - #personal-quickpay-modal (GCash / Maya mini wallet card + scanner-safe QR)
 * - Save Contact (.vcf vCard 3.0) with strict CRLF / delimiter escaping
 * - 3-Tab Edit Profile & Sections extras (Live Mood presets, Bio Chips, 6 Visibility switches,
 *   Personal Contact, GCash/Maya QR upload) + Row 2 auto-balance + Floating Dock sync
 * Zero external dependencies. Strict textContent rendering (zero raw innerHTML).
 */
(() => {
  'use strict';

  const MOOD_PRESETS = [
    { emoji: '☕', text: 'At a cafe' },
    { emoji: '🎮', text: 'Down for RG' },
    { emoji: '🎧', text: 'Chill mode' },
    { emoji: '📚', text: 'Studying' },
    { emoji: '✨', text: 'Free to chat' },
  ];

  const MAX_BIO_CHIPS = 3;
  const MAX_CHIP_LEN = 18;

  /* ========================================================================
     Standards-Compliant Pure Vanilla JS QR Code Encoder (ISO/IEC 18004)
     Byte mode, ECC Level M, Versions 1–8 (supports URLs up to ~152 UTF-8 bytes)
     ======================================================================== */
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i += 1) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i += 1) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]);

  const rsGeneratorPoly = (degree) => {
    let poly = new Uint8Array([1]);
    for (let i = 0; i < degree; i += 1) {
      const next = new Uint8Array(poly.length + 1);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j += 1) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  };

  const rsEncode = (data, ecLen) => {
    const gen = rsGeneratorPoly(ecLen);
    const res = new Uint8Array(data.length + ecLen);
    res.set(data);
    for (let i = 0; i < data.length; i += 1) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j += 1) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  };

  // Versions 1–8 ECC Level M: [totalDataCw, ecPerBlock, g1Blocks, g1DataCw, g2Blocks, g2DataCw, alignCenters]
  const QR_SPEC_M = {
    1: { dataCw: 16, ec: 10, g1: 1, g1Cw: 16, g2: 0, g2Cw: 0, align: [] },
    2: { dataCw: 28, ec: 16, g1: 1, g1Cw: 28, g2: 0, g2Cw: 0, align: [6, 18] },
    3: { dataCw: 44, ec: 26, g1: 1, g1Cw: 44, g2: 0, g2Cw: 0, align: [6, 22] },
    4: { dataCw: 64, ec: 18, g1: 2, g1Cw: 32, g2: 0, g2Cw: 0, align: [6, 26] },
    5: { dataCw: 86, ec: 24, g1: 2, g1Cw: 43, g2: 0, g2Cw: 0, align: [6, 30] },
    6: { dataCw: 108, ec: 16, g1: 4, g1Cw: 27, g2: 0, g2Cw: 0, align: [6, 34] },
    7: { dataCw: 124, ec: 18, g1: 4, g1Cw: 31, g2: 0, g2Cw: 0, align: [6, 22, 38] },
    8: { dataCw: 154, ec: 22, g1: 2, g1Cw: 38, g2: 2, g2Cw: 39, align: [6, 24, 42] },
  };

  const bchFormatInfo = (eccBits, mask) => {
    const data = (eccBits << 3) | mask;
    let rem = data << 10;
    for (let i = 14; i >= 10; i -= 1) {
      if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  };

  const bchVersionInfo = (version) => {
    let rem = version << 12;
    for (let i = 17; i >= 12; i -= 1) {
      if ((rem >>> i) & 1) rem ^= 0x1f25 << (i - 12);
    }
    return (version << 12) | rem;
  };

  const encodeQrMatrix = (text) => {
    const bytes = new TextEncoder().encode(String(text || 'https://example.com'));
    let version = 1;
    while (version <= 8 && (4 + 8 + bytes.length * 8) > QR_SPEC_M[version].dataCw * 8) {
      version += 1;
    }
    if (version > 8) version = 8;
    const spec = QR_SPEC_M[version];
    const maxBytes = spec.dataCw - 2;
    const payload = bytes.length > maxBytes ? bytes.slice(0, maxBytes) : bytes;

    // 1. Build Byte-Mode data bit stream
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i -= 1) bits.push((val >>> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode
    pushBits(payload.length, 8);
    payload.forEach((b) => pushBits(b, 8));
    const maxBits = spec.dataCw * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < termLen; i += 1) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let cw = 0;
      for (let b = 0; b < 8; b += 1) cw = (cw << 1) | bits[i + b];
      dataCw.push(cw);
    }
    let padToggle = true;
    while (dataCw.length < spec.dataCw) {
      dataCw.push(padToggle ? 0xec : 0x11);
      padToggle = !padToggle;
    }

    // 2. Split into blocks, compute Reed-Solomon EC & interleave
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let i = 0; i < spec.g1; i += 1) {
      const blk = new Uint8Array(dataCw.slice(offset, offset + spec.g1Cw));
      offset += spec.g1Cw;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, spec.ec));
    }
    for (let i = 0; i < spec.g2; i += 1) {
      const blk = new Uint8Array(dataCw.slice(offset, offset + spec.g2Cw));
      offset += spec.g2Cw;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, spec.ec));
    }

    const interleaved = [];
    const maxDataBlockLen = Math.max(spec.g1Cw, spec.g2Cw);
    for (let i = 0; i < maxDataBlockLen; i += 1) {
      dataBlocks.forEach((blk) => {
        if (i < blk.length) interleaved.push(blk[i]);
      });
    }
    for (let i = 0; i < spec.ec; i += 1) {
      ecBlocks.forEach((blk) => {
        if (i < blk.length) interleaved.push(blk[i]);
      });
    }

    const fullBits = [];
    interleaved.forEach((cw) => {
      for (let b = 7; b >= 0; b -= 1) fullBits.push((cw >>> b) & 1);
    });

    // 3. Build base matrix with function patterns
    const size = version * 4 + 17;
    const base = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, dark) => {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      base[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    };

    const drawFinder = (tr, tc) => {
      for (let dr = -1; dr <= 7; dr += 1) {
        for (let dc = -1; dc <= 7; dc += 1) {
          const r = tr + dr;
          const c = tc + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const isDark = inOuter && (
            dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
          );
          setFunc(r, c, isDark);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    const aligns = spec.align;
    for (let i = 0; i < aligns.length; i += 1) {
      for (let j = 0; j < aligns.length; j += 1) {
        const ar = aligns[i];
        const ac = aligns[j];
        const overlapsFinder = (
          (ar < 9 && ac < 9) ||
          (ar < 9 && ac >= size - 8) ||
          (ar >= size - 8 && ac < 9)
        );
        if (overlapsFinder) continue;
        for (let dr = -2; dr <= 2; dr += 1) {
          for (let dc = -2; dc <= 2; dc += 1) {
            const d = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(ar + dr, ac + dc, d === 0 || d === 2);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i += 1) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Dark module
    setFunc(size - 8, 8, true);

    // Reserve format info strips
    for (let i = 0; i < 9; i += 1) {
      if (i !== 6) {
        isFunc[8][i] = 1;
        isFunc[i][8] = 1;
      }
    }
    for (let i = 0; i < 8; i += 1) {
      isFunc[8][size - 1 - i] = 1;
      isFunc[size - 1 - i][8] = 1;
    }

    // Version info (V7 & V8)
    if (version >= 7) {
      const vBits = bchVersionInfo(version);
      for (let i = 0; i < 18; i += 1) {
        const bit = (vBits >>> i) & 1;
        const r = Math.floor(i / 3);
        const c = (size - 11) + (i % 3);
        setFunc(r, c, bit === 1);
        setFunc(c, r, bit === 1);
      }
    }

    // 4. Zigzag data placement
    let bitIdx = 0;
    let upward = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col -= 1;
      for (let step = 0; step < size; step += 1) {
        const r = upward ? (size - 1 - step) : step;
        for (let dx = 0; dx < 2; dx += 1) {
          const c = col - dx;
          if (!isFunc[r][c]) {
            base[r][c] = bitIdx < fullBits.length ? fullBits[bitIdx] : 0;
            bitIdx += 1;
          }
        }
      }
      upward = !upward;
    }

    const maskPredicates = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (_r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2 + (r * c) % 3) === 0,
      (r, c) => (((r * c) % 2 + (r * c) % 3) % 2) === 0,
      (r, c) => (((r + c) % 2 + (r * c) % 3) % 2) === 0,
    ];

    const applyMaskAndFormat = (mask) => {
      const m = base.map((row) => new Uint8Array(row));
      const fn = maskPredicates[mask];
      for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
          if (!isFunc[r][c] && fn(r, c)) m[r][c] ^= 1;
        }
      }
      // ECC Level M indicator = 00
      const fBits = bchFormatInfo(0b00, mask);
      const getBit = (idx) => (fBits >>> idx) & 1;

      // Top-left copy
      for (let i = 0; i <= 5; i += 1) m[8][i] = getBit(14 - i);
      m[8][7] = getBit(8);
      m[8][8] = getBit(7);
      m[7][8] = getBit(6);
      for (let i = 0; i <= 5; i += 1) m[5 - i][8] = getBit(5 - i);

      // Split copy (bottom-left & top-right)
      for (let i = 0; i < 7; i += 1) m[size - 1 - i][8] = getBit(14 - i);
      for (let i = 0; i < 8; i += 1) m[8][size - 8 + i] = getBit(7 - i);

      return m;
    };

    const scorePenalty = (m) => {
      let pen = 0;
      let darkCount = 0;
      for (let r = 0; r < size; r += 1) {
        let rowRun = 1;
        let colRun = 1;
        for (let c = 0; c < size; c += 1) {
          if (m[r][c]) darkCount += 1;
          if (c > 0) {
            if (m[r][c] === m[r][c - 1]) rowRun += 1;
            else {
              if (rowRun >= 5) pen += 3 + (rowRun - 5);
              rowRun = 1;
            }
            if (m[c][r] === m[c - 1][r]) colRun += 1;
            else {
              if (colRun >= 5) pen += 3 + (colRun - 5);
              colRun = 1;
            }
          }
          if (r < size - 1 && c < size - 1) {
            const v = m[r][c];
            if (m[r][c + 1] === v && m[r + 1][c] === v && m[r + 1][c + 1] === v) pen += 3;
          }
        }
        if (rowRun >= 5) pen += 3 + (rowRun - 5);
        if (colRun >= 5) pen += 3 + (colRun - 5);
      }

      const checkPattern = (arr) => {
        let hits = 0;
        for (let i = 0; i <= arr.length - 11; i += 1) {
          const p1 = (
            arr[i] === 1 && arr[i + 1] === 0 && arr[i + 2] === 1 && arr[i + 3] === 1 &&
            arr[i + 4] === 1 && arr[i + 5] === 0 && arr[i + 6] === 1 &&
            arr[i + 7] === 0 && arr[i + 8] === 0 && arr[i + 9] === 0 && arr[i + 10] === 0
          );
          const p2 = (
            arr[i] === 0 && arr[i + 1] === 0 && arr[i + 2] === 0 && arr[i + 3] === 0 &&
            arr[i + 4] === 1 && arr[i + 5] === 0 && arr[i + 6] === 1 &&
            arr[i + 7] === 1 && arr[i + 8] === 1 && arr[i + 9] === 0 && arr[i + 10] === 1
          );
          if (p1 || p2) hits += 1;
        }
        return hits * 40;
      };

      for (let i = 0; i < size; i += 1) {
        pen += checkPattern(m[i]);
        const col = [];
        for (let r = 0; r < size; r += 1) col.push(m[r][i]);
        pen += checkPattern(col);
      }

      const pct = (darkCount * 100) / (size * size);
      pen += Math.floor(Math.abs(pct - 50) / 5) * 10;
      return pen;
    };

    let bestMatrix = null;
    let bestScore = Infinity;
    for (let mask = 0; mask < 8; mask += 1) {
      const candidate = applyMaskAndFormat(mask);
      const sc = scorePenalty(candidate);
      if (sc < bestScore) {
        bestScore = sc;
        bestMatrix = candidate;
      }
    }
    return bestMatrix;
  };

  const drawQrToCanvas = (canvas, url, targetPx = 220) => {
    const matrix = encodeQrMatrix(url);
    const quiet = 3;
    const totalModules = matrix.length + quiet * 2;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const scale = Math.max(2, Math.floor((targetPx * dpr) / totalModules));
    const px = totalModules * scale;

    canvas.width = px;
    canvas.height = px;
    canvas.style.width = `${Math.round(px / dpr)}px`;
    canvas.style.height = `${Math.round(px / dpr)}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return matrix;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = '#111114';
    for (let r = 0; r < matrix.length; r += 1) {
      for (let c = 0; c < matrix.length; c += 1) {
        if (matrix[r][c]) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
    return matrix;
  };

  /* ========================================================================
     Personal Mode Interactive State & Helpers
     ======================================================================== */
  const $ = (id) => document.getElementById(id);
  const desktopQuery = window.matchMedia('(min-width: 768px)');
  const isBusinessMode = (ctxArg) => {
    if (document.body?.dataset?.profileType === 'business') return true;
    try {
      return window.BusinessStore?.getProfileType?.(ctxArg) === 'business';
    } catch {
      return false;
    }
  };
  const isViewMode = () => document.body.dataset.mode === 'view';

  let currentMeta = null;
  let draftChips = [];
  let draftVisibility = null;
  let draftQr = { gcash: '', maya: '' };
  let activeQpProvider = 'gcash';
  let shareTriggerEl = null;
  let qpTriggerEl = null;
  let shareCloseTimer = null;
  let qpCloseTimer = null;

  const showToast = (msg) => {
    const el = $('toast');
    if (!el) return;
    window.clearTimeout(window.__profileToastTimer);
    el.textContent = msg;
    el.classList.add('is-visible');
    window.__profileToastTimer = window.setTimeout(() => {
      el.classList.remove('is-visible');
    }, 2800);
  };

  const copyText = async (text) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  };

  const getCleanProfileUrl = () => {
    const loc = window.location;
    const params = new URLSearchParams(loc.search);
    const slug = params.get('u');
    const base = `${loc.origin}${loc.pathname}`;
    return slug ? `${base}?u=${encodeURIComponent(slug)}` : base;
  };

  const getActiveProfileInfo = () => {
    const displayName = $('hero-title')?.textContent?.trim() || 'M&N Card';
    const handle = document.querySelector('.hero-handle')?.textContent?.trim() || '@mncard';
    const avatarImg = $('hero-avatar-img');
    const avatarSrc = avatarImg && !avatarImg.hidden ? avatarImg.getAttribute('src') : '';
    const initials = document.querySelector('.hero-avatar-wrap .avatar-frame')?.getAttribute('data-initials') || 'MN';
    const noteBio = document.querySelector('.note-copy')?.textContent?.trim() || '';
    const slug = new URLSearchParams(window.location.search).get('u') || handle.replace(/^@+/, '') || 'mn-card';
    return { displayName, handle, avatarSrc, initials, noteBio, slug };
  };

  const escapeVCard = (val) => String(val || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');

  const downloadPersonalVCard = () => {
    if (!currentMeta) return;
    const info = getActiveProfileInfo();
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${escapeVCard(info.displayName)}`,
    ];
    if (info.handle) lines.push(`NICKNAME:${escapeVCard(info.handle)}`);
    const rawTel = String(currentMeta.contact?.phone || '').replace(/[^\d+]/g, '');
    if (rawTel) lines.push(`TEL;TYPE=CELL,VOICE:${rawTel}`);
    const email = String(currentMeta.contact?.email || '').replace(/[\r\n]/g, '').trim();
    if (email) lines.push(`EMAIL:${escapeVCard(email)}`);
    const noteParts = [];
    if (currentMeta.bioChips?.length) noteParts.push(currentMeta.bioChips.join(' · '));
    if (info.noteBio) noteParts.push(info.noteBio.replace(/[\r\n]+/g, ' ').trim());
    if (noteParts.length) lines.push(`NOTE:${escapeVCard(noteParts.join(' — '))}`);
    lines.push(`URL:${getCleanProfileUrl().replace(/[\r\n]/g, '')}`);
    lines.push('END:VCARD');

    const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    const safeSlug = info.slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') || 'contact';
    a.download = `${safeSlug}.vcf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(objUrl), 1000);
    showToast('Contact card saved');
  };

  const hasProviderConfigured = (p) => {
    const entry = currentMeta?.quickPay?.[p];
    return Boolean(entry && (entry.accountNumber || entry.qrUrl));
  };

  const syncBodyScrollLock = () => {
    const anyMobileSheetOpen = Boolean(
      !desktopQuery.matches &&
      document.querySelector(
        '.add-game-dialog.is-open, .song-search-dialog.is-open, .add-photo-dialog.is-open, .theme-picker-dialog.is-open, .moment-modal.is-open, .profile-modal.is-open, .social-modal.is-open, .personal-share-modal.is-open, .personal-quickpay-modal.is-open'
      )
    );
    document.body.classList.toggle('has-sheet-open', anyMobileSheetOpen);
    window.ProfileDock?.setHidden?.(anyMobileSheetOpen);
  };

  const closeOtherOverlays = () => {
    window.ProfileDock?.close?.();
    document.dispatchEvent(new CustomEvent('profile:close-dock'));
    document.dispatchEvent(new CustomEvent('profile:close-games-sheet'));
    document.dispatchEvent(new CustomEvent('profile:close-song-sheet'));
    document.dispatchEvent(new CustomEvent('profile:close-photo-sheet'));
    document.dispatchEvent(new CustomEvent('profile:close-theme-sheet'));
    document.dispatchEvent(new CustomEvent('profile:close-moment-sheet'));
    document.dispatchEvent(new CustomEvent('profile:close-social-sheet'));
    document.dispatchEvent(new CustomEvent('profile:close-profile-sheet'));
  };

  /* ------------------------------------------------------------------------
     Render Hero Upgrades & Dynamic Section Visibility
     ------------------------------------------------------------------------ */
  const renderPersonalHero = () => {
    if (isBusinessMode() || !currentMeta) return;

    // 1. Live Mood Pill
    const moodBtn = $('personal-mood-pill');
    if (moodBtn) {
      const emoji = (currentMeta.liveMood?.emoji || '').trim();
      const text = (currentMeta.liveMood?.text || '').trim();
      const combined = [emoji, text].filter(Boolean).join(' ');
      if (combined) {
        moodBtn.textContent = combined;
        moodBtn.hidden = false;
        moodBtn.classList.toggle('is-interactive', !isViewMode());
        if (isViewMode()) {
          moodBtn.setAttribute('aria-label', `Current status: ${combined}`);
          moodBtn.tabIndex = -1;
        } else {
          moodBtn.setAttribute('aria-label', `Edit mood: ${combined}`);
          moodBtn.tabIndex = 0;
        }
      } else {
        moodBtn.textContent = '';
        moodBtn.hidden = true;
      }
    }

    // 2. Bio Micro-Chips (max 3)
    const chipsWrap = $('personal-bio-chips');
    if (chipsWrap) {
      chipsWrap.textContent = '';
      const chips = Array.isArray(currentMeta.bioChips) ? currentMeta.bioChips.slice(0, MAX_BIO_CHIPS) : [];
      chipsWrap.hidden = chips.length === 0;
      chips.forEach((chip) => {
        const span = document.createElement('span');
        span.className = 'personal-bio-chip';
        span.textContent = chip;
        chipsWrap.appendChild(span);
      });
    }

    // 3. Action Bar (Share/QR always, Save Contact & Quick Pay conditional)
    const saveBtn = $('personal-save-contact-btn');
    if (saveBtn) {
      saveBtn.hidden = !currentMeta.visibility?.saveContact;
    }

    const qpBtn = $('personal-quickpay-btn');
    const qpDot = $('personal-qp-dot');
    if (qpBtn) {
      const gcashReady = hasProviderConfigured('gcash');
      const mayaReady = hasProviderConfigured('maya');
      const anyReady = gcashReady || mayaReady;
      const showQp = Boolean(currentMeta.visibility?.quickPay) && (anyReady || !isViewMode());
      qpBtn.hidden = !showQp;
      if (qpDot) {
        qpDot.dataset.provider = !gcashReady && mayaReady ? 'maya' : 'gcash';
      }
    }
  };

  const applySectionVisibility = () => {
    if (isBusinessMode() || !currentMeta) return;
    const vis = currentMeta.visibility || {};

    const aboutEl = $('about');
    const bookEl = $('memory-book');
    const mobileMusicSlot = $('flow-player-mobile-slot');
    const momentsEl = $('moments');
    const gamesEl = $('games');
    const bentoGrid = document.querySelector('.bento-grid');

    const showNote = vis.flowNote !== false;
    const showBook = vis.memoryBook !== false;
    const showMoments = vis.moments !== false;
    const showGames = vis.games !== false;

    if (aboutEl) {
      aboutEl.hidden = !showNote;
      aboutEl.classList.toggle('personal-section-hidden', !showNote);
    }
    if (mobileMusicSlot) {
      mobileMusicSlot.classList.toggle('personal-section-hidden', !showNote);
    }
    if (!showNote) {
      document.querySelectorAll('audio').forEach((a) => {
        try {
          if (!a.paused) a.pause();
        } catch {
          // Ignore
        }
      });
    }

    if (bookEl) {
      bookEl.hidden = !showBook;
      bookEl.classList.toggle('personal-section-hidden', !showBook);
    }
    if (momentsEl) {
      momentsEl.hidden = !showMoments;
      momentsEl.classList.toggle('personal-section-hidden', !showMoments);
    }
    if (gamesEl) {
      gamesEl.hidden = !showGames;
      gamesEl.classList.toggle('personal-section-hidden', !showGames);
    }

    if (bentoGrid) {
      const visibleCount = (showNote ? 1 : 0) + (showBook ? 1 : 0);
      bentoGrid.hidden = visibleCount === 0;
      bentoGrid.classList.toggle('row-2-single', visibleCount === 1);
    }

    try {
      window.dispatchEvent(new CustomEvent('mn:personal-visibility-changed', { detail: vis }));
    } catch {
      // Ignore
    }
    window.FloatingDock?.syncVisibility?.();
  };

  /* ------------------------------------------------------------------------
     #personal-share-modal (Pure-JS QR + Copy + Web Share + PNG Pass Export)
     ------------------------------------------------------------------------ */
  const openShareModal = (triggerEl) => {
    const modal = $('personal-share-modal');
    const backdrop = $('personal-share-backdrop');
    if (!modal || !backdrop || isBusinessMode()) return;

    closeOtherOverlays();
    closeQuickPayModal(false);
    window.clearTimeout(shareCloseTimer);
    shareTriggerEl = triggerEl || document.activeElement;

    const info = getActiveProfileInfo();
    const url = getCleanProfileUrl();

    if ($('personal-share-name')) $('personal-share-name').textContent = info.displayName;
    if ($('personal-share-handle')) $('personal-share-handle').textContent = info.handle;
    const avatarWrap = $('personal-share-avatar');
    const avatarImg = $('personal-share-avatar-img');
    if (avatarWrap && avatarImg) {
      avatarWrap.setAttribute('data-initials', info.initials);
      if (info.avatarSrc) {
        avatarImg.src = info.avatarSrc;
        avatarImg.alt = info.displayName;
        avatarImg.hidden = false;
        avatarImg.onerror = () => { avatarImg.hidden = true; };
      } else {
        avatarImg.removeAttribute('src');
        avatarImg.hidden = true;
      }
    }

    const canvas = $('personal-share-qr-canvas');
    if (canvas) drawQrToCanvas(canvas, url, 200);

    const nativeShareBtn = $('personal-share-native-btn');
    if (nativeShareBtn) {
      nativeShareBtn.disabled = false;
    }

    backdrop.hidden = false;
    modal.hidden = false;
    void modal.offsetHeight;
    modal.classList.add('is-open');
    backdrop.classList.add('is-open');
    syncBodyScrollLock();
  };

  const closeShareModal = (restoreFocus = false) => {
    const modal = $('personal-share-modal');
    const backdrop = $('personal-share-backdrop');
    if (!modal || !backdrop || modal.hidden) return;
    modal.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    syncBodyScrollLock();
    window.clearTimeout(shareCloseTimer);
    shareCloseTimer = window.setTimeout(() => {
      if (modal.classList.contains('is-open')) return;
      modal.hidden = true;
      backdrop.hidden = true;
      if (restoreFocus && shareTriggerEl?.isConnected) {
        shareTriggerEl.focus({ preventScroll: true });
      }
    }, 240);
  };

  const exportShareQrPng = () => {
    const info = getActiveProfileInfo();
    const url = getCleanProfileUrl();
    const matrix = encodeQrMatrix(url);

    const w = 600;
    const h = 720;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    // Crisp white rounded pass background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(20, 20, 24, 0.08)';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    // Header Name & Handle
    ctx.fillStyle = '#141418';
    ctx.font = '700 32px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(info.displayName.slice(0, 26), w / 2, 92);

    ctx.fillStyle = '#5F6170';
    ctx.font = '500 22px Inter, system-ui, sans-serif';
    ctx.fillText(info.handle.slice(0, 32), w / 2, 128);

    // Crisp integer-scaled QR matrix
    const quiet = 3;
    const totalMod = matrix.length + quiet * 2;
    const cell = Math.floor(420 / totalMod);
    const qrPx = totalMod * cell;
    const startX = Math.floor((w - qrPx) / 2);
    const startY = 178;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(startX, startY, qrPx, qrPx);
    ctx.fillStyle = '#111114';
    for (let r = 0; r < matrix.length; r += 1) {
      for (let c = 0; c < matrix.length; c += 1) {
        if (matrix[r][c]) {
          ctx.fillRect(startX + (c + quiet) * cell, startY + (r + quiet) * cell, cell, cell);
        }
      }
    }

    // Subtle M&N CARD micro-footer
    ctx.fillStyle = '#6C6E7C';
    ctx.font = '700 18px Inter, system-ui, sans-serif';
    ctx.fillText('M&N CARD', w / 2, 650);

    try {
      const dataUrl = out.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      const safeSlug = info.slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') || 'mn-card';
      a.download = `${safeSlug}-qr.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('QR pass downloaded!');
    } catch {
      showToast('Could not export QR image.');
    }
  };

  /* ------------------------------------------------------------------------
     #personal-quickpay-modal (GCash / Maya Mini E-Wallet)
     ------------------------------------------------------------------------ */
  const renderQuickPayModal = () => {
    const gcashReady = hasProviderConfigured('gcash');
    const mayaReady = hasProviderConfigured('maya');
    const tabGcash = $('personal-qp-tab-gcash');
    const tabMaya = $('personal-qp-tab-maya');
    const viewOnly = isViewMode();

    if (tabGcash) tabGcash.hidden = viewOnly && !gcashReady;
    if (tabMaya) tabMaya.hidden = viewOnly && !mayaReady;

    if (!hasProviderConfigured(activeQpProvider)) {
      if (gcashReady) activeQpProvider = 'gcash';
      else if (mayaReady) activeQpProvider = 'maya';
    }

    if (tabGcash) {
      const active = activeQpProvider === 'gcash';
      tabGcash.classList.toggle('is-active', active);
      tabGcash.setAttribute('aria-selected', String(active));
    }
    if (tabMaya) {
      const active = activeQpProvider === 'maya';
      tabMaya.classList.toggle('is-active', active);
      tabMaya.setAttribute('aria-selected', String(active));
    }

    const entry = currentMeta?.quickPay?.[activeQpProvider] || { accountName: '', accountNumber: '', qrUrl: '' };
    const card = $('personal-qp-card');
    if (card) card.dataset.provider = activeQpProvider;
    if ($('personal-qp-wordmark')) {
      $('personal-qp-wordmark').textContent = activeQpProvider === 'maya' ? 'maya' : 'GCash';
    }
    if ($('personal-qp-acc-name')) {
      $('personal-qp-acc-name').textContent = entry.accountName || (activeQpProvider === 'maya' ? 'Maya Wallet' : 'GCash Wallet');
    }
    if ($('personal-qp-acc-num')) {
      $('personal-qp-acc-num').textContent = entry.accountNumber || '—';
      $('personal-qp-acc-num').hidden = !entry.accountNumber;
    }
    if ($('personal-qp-copy-btn')) {
      $('personal-qp-copy-btn').hidden = !entry.accountNumber;
    }

    const qrWrap = $('personal-qp-qr-wrap');
    const qrImg = $('personal-qp-qr-img');
    if (qrWrap && qrImg) {
      if (entry.qrUrl) {
        qrImg.src = entry.qrUrl;
        qrImg.alt = `${activeQpProvider === 'maya' ? 'Maya' : 'GCash'} payment QR`;
        qrWrap.hidden = false;
      } else {
        qrImg.removeAttribute('src');
        qrWrap.hidden = true;
      }
    }
  };

  const openQuickPayModal = (triggerEl) => {
    if (isBusinessMode() || !currentMeta) return;
    const gcashReady = hasProviderConfigured('gcash');
    const mayaReady = hasProviderConfigured('maya');
    if (!gcashReady && !mayaReady) {
      if (!isViewMode()) {
        document.dispatchEvent(new CustomEvent('profile:open-modal-tab', { detail: { tab: 'pay' } }));
        showToast('Add a GCash or Maya account to enable Quick Pay.');
      }
      return;
    }

    const modal = $('personal-quickpay-modal');
    const backdrop = $('personal-quickpay-backdrop');
    if (!modal || !backdrop) return;

    closeOtherOverlays();
    closeShareModal(false);
    window.clearTimeout(qpCloseTimer);
    qpTriggerEl = triggerEl || document.activeElement;
    activeQpProvider = gcashReady ? 'gcash' : 'maya';
    renderQuickPayModal();

    backdrop.hidden = false;
    modal.hidden = false;
    void modal.offsetHeight;
    modal.classList.add('is-open');
    backdrop.classList.add('is-open');
    syncBodyScrollLock();
  };

  const closeQuickPayModal = (restoreFocus = false) => {
    const modal = $('personal-quickpay-modal');
    const backdrop = $('personal-quickpay-backdrop');
    if (!modal || !backdrop || modal.hidden) return;
    modal.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    syncBodyScrollLock();
    window.clearTimeout(qpCloseTimer);
    qpCloseTimer = window.setTimeout(() => {
      if (modal.classList.contains('is-open')) return;
      modal.hidden = true;
      backdrop.hidden = true;
      if (restoreFocus && qpTriggerEl?.isConnected) {
        qpTriggerEl.focus({ preventScroll: true });
      }
    }, 240);
  };

  /* ------------------------------------------------------------------------
     #profile-modal Tabs 2 & 3 (Vibe & Sections + Contact & Pay)
     ------------------------------------------------------------------------ */
  const renderMoodPresets = () => {
    const wrap = $('pm-mood-presets');
    if (!wrap) return;
    wrap.textContent = '';
    const curEmoji = ($('pm-mood-emoji')?.value || '').trim();
    const curText = ($('pm-mood-text')?.value || '').trim();

    MOOD_PRESETS.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pm-preset-chip';
      const active = curEmoji === p.emoji && curText === p.text;
      btn.classList.toggle('is-active', active);
      btn.textContent = `${p.emoji} ${p.text}`;
      btn.addEventListener('click', () => {
        if ($('pm-mood-emoji')) $('pm-mood-emoji').value = p.emoji;
        if ($('pm-mood-text')) $('pm-mood-text').value = p.text;
        renderMoodPresets();
      });
      wrap.appendChild(btn);
    });

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'pm-preset-chip is-clear';
    clearBtn.textContent = 'Clear';
    clearBtn.addEventListener('click', () => {
      if ($('pm-mood-emoji')) $('pm-mood-emoji').value = '';
      if ($('pm-mood-text')) $('pm-mood-text').value = '';
      renderMoodPresets();
    });
    wrap.appendChild(clearBtn);
  };

  const renderDraftChips = () => {
    const list = $('pm-chips-list');
    const addInput = $('pm-chip-input');
    const addBtn = $('pm-chip-add-btn');
    if (!list) return;
    list.textContent = '';

    draftChips.forEach((chip, idx) => {
      const pill = document.createElement('span');
      pill.className = 'pm-chip-item';
      const label = document.createElement('span');
      label.textContent = chip;
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'pm-chip-remove';
      removeBtn.setAttribute('aria-label', `Remove ${chip}`);
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => {
        draftChips = draftChips.filter((_, i) => i !== idx);
        renderDraftChips();
      });
      pill.append(label, removeBtn);
      list.appendChild(pill);
    });

    const full = draftChips.length >= MAX_BIO_CHIPS;
    if (addInput) addInput.disabled = full;
    if (addBtn) addBtn.disabled = full;
  };

  const addDraftChip = () => {
    const input = $('pm-chip-input');
    if (!input || draftChips.length >= MAX_BIO_CHIPS) return;
    const val = input.value.trim().slice(0, MAX_CHIP_LEN);
    if (!val) return;
    if (!draftChips.some((c) => c.toLowerCase() === val.toLowerCase())) {
      draftChips = [...draftChips, val];
    }
    input.value = '';
    renderDraftChips();
  };

  const syncQrPreviewFor = (provider) => {
    const img = $(`pm-qp-${provider}-preview`);
    const label = $(`pm-qp-${provider}-upload-label`);
    const rem = $(`pm-qp-${provider}-remove-btn`);
    const url = draftQr[provider] || '';
    if (img) {
      if (url) { img.src = url; img.hidden = false; }
      else { img.removeAttribute('src'); img.hidden = true; }
    }
    if (label) label.textContent = url ? 'Replace QR' : 'Upload QR';
    if (rem) rem.hidden = !url;
  };

  const syncVisibilitySwitches = () => {
    document.querySelectorAll('[data-pm-vis]').forEach((btn) => {
      const key = btn.dataset.pmVis;
      const on = Boolean(draftVisibility?.[key]);
      btn.setAttribute('aria-checked', String(on));
      btn.classList.toggle('is-on', on);
    });
  };

  const populateModalExtras = () => {
    if (!currentMeta) return;
    if ($('pm-mood-emoji')) $('pm-mood-emoji').value = currentMeta.liveMood?.emoji || '';
    if ($('pm-mood-text')) $('pm-mood-text').value = currentMeta.liveMood?.text || '';
    renderMoodPresets();

    draftChips = Array.isArray(currentMeta.bioChips) ? [...currentMeta.bioChips] : [];
    if ($('pm-chip-input')) $('pm-chip-input').value = '';
    renderDraftChips();

    draftVisibility = {
      flowNote: currentMeta.visibility?.flowNote !== false,
      memoryBook: currentMeta.visibility?.memoryBook !== false,
      moments: currentMeta.visibility?.moments !== false,
      games: currentMeta.visibility?.games !== false,
      quickPay: Boolean(currentMeta.visibility?.quickPay),
      saveContact: Boolean(currentMeta.visibility?.saveContact),
    };
    syncVisibilitySwitches();

    if ($('pm-contact-phone')) $('pm-contact-phone').value = currentMeta.contact?.phone || '';
    if ($('pm-contact-email')) $('pm-contact-email').value = currentMeta.contact?.email || '';

    if ($('pm-qp-gcash-name')) $('pm-qp-gcash-name').value = currentMeta.quickPay?.gcash?.accountName || '';
    if ($('pm-qp-gcash-num')) $('pm-qp-gcash-num').value = currentMeta.quickPay?.gcash?.accountNumber || '';
    draftQr.gcash = currentMeta.quickPay?.gcash?.qrUrl || '';
    syncQrPreviewFor('gcash');

    if ($('pm-qp-maya-name')) $('pm-qp-maya-name').value = currentMeta.quickPay?.maya?.accountName || '';
    if ($('pm-qp-maya-num')) $('pm-qp-maya-num').value = currentMeta.quickPay?.maya?.accountNumber || '';
    draftQr.maya = currentMeta.quickPay?.maya?.qrUrl || '';
    syncQrPreviewFor('maya');

    if ($('pm-qp-error')) { $('pm-qp-error').hidden = true; $('pm-qp-error').textContent = ''; }
  };

  const saveFromModal = async () => {
    if (!window.PersonalMetaStore || isBusinessMode()) return null;
    const nextMeta = {
      liveMood: {
        emoji: ($('pm-mood-emoji')?.value || '').trim().slice(0, 8),
        text: ($('pm-mood-text')?.value || '').trim().slice(0, 24),
      },
      bioChips: draftChips.slice(0, MAX_BIO_CHIPS),
      visibility: draftVisibility || {
        flowNote: true,
        memoryBook: true,
        moments: true,
        games: true,
        quickPay: false,
        saveContact: false,
      },
      contact: {
        phone: ($('pm-contact-phone')?.value || '').trim().slice(0, 24),
        email: ($('pm-contact-email')?.value || '').trim().slice(0, 80),
      },
      quickPay: {
        gcash: {
          accountName: ($('pm-qp-gcash-name')?.value || '').trim().slice(0, 50),
          accountNumber: ($('pm-qp-gcash-num')?.value || '').trim().slice(0, 24),
          qrUrl: draftQr.gcash || '',
        },
        maya: {
          accountName: ($('pm-qp-maya-name')?.value || '').trim().slice(0, 50),
          accountNumber: ($('pm-qp-maya-num')?.value || '').trim().slice(0, 24),
          qrUrl: draftQr.maya || '',
        },
      },
    };
    const res = await window.PersonalMetaStore.save(nextMeta);
    currentMeta = res.data;
    renderPersonalHero();
    applySectionVisibility();
    return res;
  };

  /* ------------------------------------------------------------------------
     Event Wiring & Boot
     ------------------------------------------------------------------------ */
  const bindEvents = () => {
    $('personal-mood-pill')?.addEventListener('click', () => {
      if (isViewMode() || isBusinessMode()) return;
      document.dispatchEvent(new CustomEvent('profile:open-modal-tab', { detail: { tab: 'vibe' } }));
    });

    $('personal-share-btn')?.addEventListener('click', (e) => openShareModal(e.currentTarget));
    $('personal-save-contact-btn')?.addEventListener('click', downloadPersonalVCard);
    $('personal-quickpay-btn')?.addEventListener('click', (e) => openQuickPayModal(e.currentTarget));

    // Share modal controls
    $('close-personal-share-btn')?.addEventListener('click', () => closeShareModal(true));
    $('personal-share-backdrop')?.addEventListener('click', () => closeShareModal(true));
    $('personal-share-copy-btn')?.addEventListener('click', async () => {
      const ok = await copyText(getCleanProfileUrl());
      showToast(ok ? 'Profile link copied!' : 'Please copy the URL manually.');
    });
    $('personal-share-native-btn')?.addEventListener('click', async () => {
      const info = getActiveProfileInfo();
      const url = getCleanProfileUrl();
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: `${info.displayName} — M&N Card`,
            text: `Check out ${info.displayName} on M&N Card`,
            url,
          });
          return;
        } catch (err) {
          if (err?.name === 'AbortError') return;
        }
      }
      const ok = await copyText(url);
      showToast(ok ? 'Profile link copied!' : 'Please copy the URL manually.');
    });
    $('personal-share-save-qr-btn')?.addEventListener('click', exportShareQrPng);

    // Quick Pay modal controls
    $('close-personal-qp-btn')?.addEventListener('click', () => closeQuickPayModal(true));
    $('personal-qp-close-footer-btn')?.addEventListener('click', () => closeQuickPayModal(true));
    $('personal-quickpay-backdrop')?.addEventListener('click', () => closeQuickPayModal(true));
    $('personal-qp-tab-gcash')?.addEventListener('click', () => {
      activeQpProvider = 'gcash';
      renderQuickPayModal();
    });
    $('personal-qp-tab-maya')?.addEventListener('click', () => {
      activeQpProvider = 'maya';
      renderQuickPayModal();
    });
    $('personal-qp-copy-btn')?.addEventListener('click', async () => {
      const rawNum = String(currentMeta?.quickPay?.[activeQpProvider]?.accountNumber || '').replace(/[^\d+]/g, '');
      if (!rawNum) return;
      const ok = await copyText(rawNum);
      showToast(ok ? 'Number copied!' : 'Please copy manually.');
    });

    // Modal extras controls
    $('pm-mood-emoji')?.addEventListener('input', renderMoodPresets);
    $('pm-mood-text')?.addEventListener('input', renderMoodPresets);
    $('pm-chip-add-btn')?.addEventListener('click', addDraftChip);
    $('pm-chip-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addDraftChip();
      }
    });

    document.querySelectorAll('[data-pm-vis]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.pmVis;
        if (!draftVisibility || !key) return;
        draftVisibility[key] = !draftVisibility[key];
        syncVisibilitySwitches();
      });
    });

    ['gcash', 'maya'].forEach((provider) => {
      $(`pm-qp-${provider}-file`)?.addEventListener('change', async (e) => {
        const file = e.target?.files?.[0];
        e.target.value = '';
        if (!file) return;
        const errEl = $('pm-qp-error');
        if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
        try {
          draftQr[provider] = await window.PersonalMetaStore.uploadQuickPayQr(provider, file);
          syncQrPreviewFor(provider);
          showToast(`${provider === 'maya' ? 'Maya' : 'GCash'} QR ready — save profile to publish.`);
        } catch (err) {
          if (errEl) {
            errEl.textContent = err?.message || 'Could not process QR image.';
            errEl.hidden = false;
          }
        }
      });
      $(`pm-qp-${provider}-remove-btn`)?.addEventListener('click', () => {
        draftQr[provider] = '';
        syncQrPreviewFor(provider);
      });
    });

    // Cross-module coordination
    document.addEventListener('profile:modal-opened', populateModalExtras);
    document.addEventListener('profile:close-personal-modals', () => {
      closeShareModal(false);
      closeQuickPayModal(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if ($('personal-share-modal') && !$('personal-share-modal').hidden) {
        e.preventDefault();
        closeShareModal(true);
      } else if ($('personal-quickpay-modal') && !$('personal-quickpay-modal').hidden) {
        e.preventDefault();
        closeQuickPayModal(true);
      }
    });

    window.addEventListener('mn:personal-meta-updated', (e) => {
      if (e?.detail) {
        currentMeta = e.detail;
        renderPersonalHero();
        applySectionVisibility();
      }
    });
    window.addEventListener('mn:profile-type-changed', async () => {
      if (!isBusinessMode() && window.PersonalMetaStore) {
        currentMeta = await window.PersonalMetaStore.get();
        renderPersonalHero();
        applySectionVisibility();
      }
    });
  };

  window.PersonalExtras = {
    saveFromModal,
    encodeQrMatrix,
    applyVisibility: applySectionVisibility,
  };

  const init = async () => {
    if (!window.PersonalMetaStore) return;
    bindEvents();
    const ctx = window.AppCard?.ready ? await window.AppCard.ready() : null;
    if (isBusinessMode(ctx)) return;
    currentMeta = await window.PersonalMetaStore.get();
    renderPersonalHero();
    applySectionVisibility();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
