/**
 * M&N Card — Executive Luxury Business Profile Controller (v2.42)
 * - Unified Cinematic Business Hero + .vcf Save Contact + single-row Action Dock
 * - Asymmetric 2-column Location & Store Hours Bento Row
 * - Photo-ready Signature Menu / Services with category chips & 4-item auto-collapse
 * - Multi-Payment Brand-Colored Apple Wallet-Style Digital Payment Wallet (10 brands)
 * - High-contrast white-framed scanner-safe QR Lightbox modal
 * - Strict textContent rendering (zero raw innerHTML) & URL whitelist
 * - 100% Personal Mode isolation (body[data-profile-type="personal"])
 */
(() => {
  'use strict';

  const MAX_SERVICES = 24;
  const MAX_PAYMENTS = 10;
  const MAX_CONTACTS = 5;
  const COLLAPSE_LIMIT = 4;

  const PAYMENT_BRANDS = {
    gcash: { label: 'GCash', mark: 'G))', dot: '#007DFE', accent: '#62B6FF' },
    maya: { label: 'Maya', mark: 'maya', dot: '#00D084', accent: '#00D084' },
    bpi: { label: 'BPI', mark: 'BPI', dot: '#B11E39', accent: '#E6C27A' },
    bdo: { label: 'BDO', mark: 'BDO', dot: '#0038A8', accent: '#FDB913' },
    unionbank: { label: 'UnionBank', mark: 'UB', dot: '#F56B24', accent: '#FFD166' },
    gotyme: { label: 'GoTyme', mark: 'Go', dot: '#00D5E4', accent: '#00D5E4' },
    seabank: { label: 'SeaBank', mark: 'SB', dot: '#FF5A26', accent: '#FFB49A' },
    metrobank: { label: 'Metrobank', mark: 'MB', dot: '#0055B8', accent: '#99C7FF' },
    paypal: { label: 'PayPal', mark: 'PP', dot: '#0070BA', accent: '#7AC4FA' },
    custom: { label: 'Other', mark: 'PAY', dot: '#D9B38C', accent: '#E8D5C4' },
  };

  let currentMeta = null;
  let profileType = 'personal';
  let activeCategory = 'All';
  let isServicesExpanded = false;
  let activeWalletIdx = 0;
  let walletRiffleToken = 0;
  let walletCardsSignature = '';
  let walletCardEls = [];
  let walletStageEl = null;
  let walletShadowEl = null;
  let walletDotsEl = null;
  let walletAccountsRef = [];
  const walletActiveTimers = new Set();
  const walletReducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let activeTab = 'info';
  let editingServiceId = null;
  let editingPaymentId = null;
  let editingContactId = null;
  let draftServices = [];
  let draftServicePhotoUrl = '';
  let draftServicePhotoFile = null;
  let draftServiceOrigSource = null;
  let draftServiceObjectUrl = '';
  let draftContacts = [];
  let draftPayments = [];
  let draftPayQrUrl = '';
  let draftPayQrFile = null;
  let draftPayOrigSource = null;
  let draftPayQrObjectUrl = '';
  let lastTriggerEl = null;
  let lastQrTriggerEl = null;
  let activeQrAccount = null;
  let revealObserver = null;

  const $ = (id) => document.getElementById(id);

  const showToast = (msg) => {
    window.ProfileUI?.showToast?.(msg);
  };

  const copySafe = async (text) => {
    if (window.ProfileUI?.copyText) return window.ProfileUI.copyText(text);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Ignore
    }
    return false;
  };

  const sanitizeUrl = (raw, allowContact = true) => {
    if (window.BusinessStore?.sanitizeUrl) {
      return window.BusinessStore.sanitizeUrl(raw, { allowContact });
    }
    const val = typeof raw === 'string' ? raw.trim() : '';
    if (!val) return '';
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

  const sanitizePhoneForTel = (raw) => String(raw || '').replace(/[^\d+]/g, '');
  const isViewMode = () => document.body.dataset.mode === 'view';

  const getBrand = (provider) => PAYMENT_BRANDS[provider] || PAYMENT_BRANDS.custom;

  const getAccountTitle = (acc) => {
    const brand = getBrand(acc.provider);
    if (acc.provider === 'custom' && acc.customLabel) return acc.customLabel;
    return brand.label;
  };

  const isMessengerOrWhatsApp = (url) => {
    if (!url) return false;
    try {
      const host = new URL(url).hostname.toLowerCase();
      return (
        host === 'm.me' ||
        host.endsWith('.m.me') ||
        host === 'wa.me' ||
        host === 'api.whatsapp.com' ||
        host === 'web.whatsapp.com'
      );
    } catch {
      return false;
    }
  };

  const appendTextQuery = (url, text) => {
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}text=${encodeURIComponent(text)}`;
  };

  const createSvgEl = (tag, attrs = {}) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  };

  const createNfcWaveSvg = () => {
    const svg = createSvgEl('svg', {
      viewBox: '0 0 24 24',
      width: '20',
      height: '20',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.9',
      'stroke-linecap': 'round',
      'aria-hidden': 'true',
    });
    svg.appendChild(createSvgEl('path', { d: 'M8.5 16.5a5 5 0 0 1 0-9' }));
    svg.appendChild(createSvgEl('path', { d: 'M12 19a9 9 0 0 1 0-14' }));
    svg.appendChild(createSvgEl('path', { d: 'M15.5 21.5a13 13 0 0 1 0-19' }));
    return svg;
  };

  const createQrGlyphSvg = () => {
    const svg = createSvgEl('svg', {
      viewBox: '0 0 24 24',
      width: '22',
      height: '22',
      fill: 'currentColor',
      'aria-hidden': 'true',
    });
    svg.appendChild(createSvgEl('path', {
      d: 'M3 3h7v7H3V3zm2 2v3h3V5H5zm9-2h7v7h-7V3zm2 2v3h3V5h-3zM3 14h7v7H3v-7zm2 2v3h3v-3H5zm10-2h2v2h-2v-2zm3 0h3v3h-3v-3zm-3 3h2v2h-2v-2zm-1 2h2v2h-2v-2zm4 0h3v2h-3v-2zm-1-2h1v1h-1v-1z',
    }));
    return svg;
  };

  const hasAnyInquiryChannel = (meta) => Boolean(
    sanitizeUrl(meta?.bookingUrl, true) ||
    (meta?.email && meta.email.trim()) ||
    sanitizePhoneForTel(meta?.contactNumbers?.[0]?.number || meta?.phone)
  );

  const stripRawLabelPrefix = (raw, kind) => {
    const str = String(raw || '').trim();
    if (!str) return '';
    if (kind === 'description') return str.replace(/^(?:description|desc)\s*:\s*/i, '').trim();
    if (kind === 'category') return str.replace(/^(?:category|cat)\s*:\s*/i, '').trim();
    return str;
  };

  const formatDisplayHost = (rawUrl) => {
    try {
      const u = new URL(rawUrl);
      const path = u.pathname === '/' ? '' : u.pathname.replace(/\/+$/, '');
      return `${u.hostname.replace(/^www\./i, '')}${path}`;
    } catch {
      return String(rawUrl || '').replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    }
  };

  /* ------------------------------------------------------------------------
     Client-Side <canvas> Image Compression (Services <= 400px, QR <= 800px)
     ------------------------------------------------------------------------ */
  const compressImageToDataUrl = (file, { maxDim = 400, quality = 0.84, preservePng = false } = {}) => (
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read selected image.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image file.'));
        img.onload = () => {
          const srcW = img.naturalWidth || img.width;
          const srcH = img.naturalHeight || img.height;
          if (!srcW || !srcH) {
            reject(new Error('Empty image dimensions.'));
            return;
          }
          const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
          const w = Math.max(1, Math.round(srcW * scale));
          const h = Math.max(1, Math.round(srcH * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas unavailable.'));
            return;
          }
          if (preservePng) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, w, h);
          }
          ctx.drawImage(img, 0, 0, w, h);
          const mime = preservePng ? 'image/png' : 'image/jpeg';
          try {
            const dataUrl = canvas.toDataURL(mime, preservePng ? undefined : quality);
            canvas.toBlob(
              (blob) => resolve({ dataUrl, blob }),
              mime,
              preservePng ? undefined : quality
            );
          } catch (err) {
            reject(err);
          }
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    })
  );

  const uploadOrInlineMedia = async (file, section, opts) => {
    const compressed = await compressImageToDataUrl(file, opts);
    const ctx = window.AppCard?.state;
    if (ctx?.isSupabaseMode && ctx.canEdit && ctx.profile?.id && window.AppAuth?.uploadMediaBlob && compressed.blob) {
      try {
        return await window.AppAuth.uploadMediaBlob(ctx.profile.id, section, compressed.blob);
      } catch {
        // Gracefully fall back to compressed inline preview if Storage bucket unavailable
      }
    }
    return compressed.dataUrl;
  };

  /* ------------------------------------------------------------------------
     RFC 6350 Save Contact (.vcf) Export
     ------------------------------------------------------------------------ */
  const escapeVCard = (val) => String(val || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');

  const downloadBusinessVCard = (meta) => {
    const name = meta.businessName || $('hero-title')?.textContent?.trim() || 'M&N Business';
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${escapeVCard(name)}`,
      `ORG:${escapeVCard(name)}`,
    ];
    if (meta.category) lines.push(`TITLE:${escapeVCard(meta.category)}`);
    const contacts = Array.isArray(meta.contactNumbers) && meta.contactNumbers.length
      ? meta.contactNumbers
      : (meta.phone ? [{ label: 'Mobile', number: meta.phone }] : []);
    contacts.forEach((c) => {
      const tel = sanitizePhoneForTel(c.number);
      if (!tel) return;
      const lbl = String(c.label || '').toLowerCase();
      const telType = lbl.includes('land') || lbl.includes('office') ? 'WORK,VOICE' : 'CELL,VOICE';
      lines.push(`TEL;TYPE=${telType}:${tel}`);
    });
    if (meta.email) lines.push(`EMAIL;TYPE=WORK:${escapeVCard(meta.email.replace(/[\r\n]/g, ''))}`);
    const web = sanitizeUrl(meta.websiteUrl || meta.website, false);
    const url = web || window.location.href.replace(/[\r\n]/g, '');
    if (url) lines.push(`URL:${url}`);
    const addr = meta.address || meta.location;
    if (addr) lines.push(`ADR;TYPE=WORK:;;${escapeVCard(addr)};;;;`);
    const hrs = meta.storeHours || meta.hours;
    const noteParts = [meta.tagline, hrs].filter(Boolean);
    if (noteParts.length) lines.push(`NOTE:${escapeVCard(noteParts.join(' | '))}`);
    lines.push('END:VCARD');

    const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    const safeSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'contact';
    a.download = `${safeSlug}.vcf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(objUrl), 1000);
    showToast(`Saved ${name} contact card!`);
  };

  /* ------------------------------------------------------------------------
     1. Unified Cinematic Business Hero (#home)
     ------------------------------------------------------------------------ */
  const renderBusinessHero = (meta) => {
    const heroTitle = $('hero-title');
    const statusWrap = $('biz-hero-status');
    const statusText = $('biz-hero-status-text');
    const verifiedBadge = $('biz-verified-badge');
    const catPill = $('biz-hero-category');
    const taglineEl = $('biz-hero-tagline');

    const displayName = meta.businessName || heroTitle?.textContent?.trim() || 'Business Card';
    if (heroTitle && meta.businessName) {
      heroTitle.textContent = meta.businessName;
    }

    if (statusWrap && statusText) {
      const st = (meta.openStatus || '').trim();
      statusText.textContent = st;
      statusWrap.hidden = !st;
    }

    if (verifiedBadge) {
      const isVerified = Boolean(window.AppCard?.state?.profile?.is_verified);
      verifiedBadge.hidden = !isVerified;
    }

    if (catPill) {
      catPill.textContent = meta.category || '';
      catPill.hidden = !meta.category;
    }

    if (taglineEl) {
      taglineEl.textContent = meta.tagline || '';
      taglineEl.hidden = !meta.tagline;
    }

    // Streamlined 2-Button Action Row (Save Contact + optional Book / Inquire ->)
    const primaryCta = $('biz-primary-cta');
    const bookingUrl = sanitizeUrl(meta.bookingUrl, true);
    const hasBooking = Boolean(bookingUrl);

    if (primaryCta) {
      primaryCta.hidden = !hasBooking;
      if (hasBooking) {
        primaryCta.href = bookingUrl;
        if (/^(mailto:|tel:)/i.test(bookingUrl)) {
          primaryCta.removeAttribute('target');
          primaryCta.removeAttribute('rel');
        } else {
          primaryCta.target = '_blank';
          primaryCta.rel = 'noopener noreferrer';
        }
      }
    }

    const heroDock = $('biz-hero-dock');
    if (heroDock) heroDock.classList.toggle('is-single-cta', !hasBooking);

    const saveBtn = $('biz-save-contact-btn');
    if (saveBtn) {
      saveBtn.setAttribute('aria-label', `Save ${displayName} contact (.vcf)`);
    }
  };

  /* ------------------------------------------------------------------------
     2. Unified DIRECT CONTACT & INFO Card (#business-contact — v2.42.2)
     ------------------------------------------------------------------------ */
  const renderContactCard = (meta) => {
    const sec = $('business-contact');
    const rowsWrap = $('biz-contact-rows');
    const infoStrip = $('biz-info-strip');
    const locTile = $('biz-location-tile');
    const locVal = $('biz-location-value');
    const mapsLink = $('biz-open-maps-link');
    const hrsTile = $('biz-hours-tile');
    const hrsVal = $('biz-hours-value');
    const hrsSub = $('biz-hours-sub');
    const emptyEl = $('biz-contact-empty');
    if (!sec || !rowsWrap) return;

    const contacts = Array.isArray(meta.contactNumbers) ? meta.contactNumbers : [];
    const email = (meta.email || '').trim();
    const website = sanitizeUrl(meta.websiteUrl || meta.website, false);
    const address = (meta.address || meta.location || '').trim();
    const storeHours = (meta.storeHours || meta.hours || '').trim();
    const mapsUrl = sanitizeUrl(meta.mapsUrl, false);

    const hasRows = Boolean(contacts.length || email || website);
    const hasStrip = Boolean(address || storeHours);
    const viewOnly = isViewMode();

    if (!hasRows && !hasStrip) {
      sec.hidden = viewOnly;
      rowsWrap.textContent = '';
      rowsWrap.hidden = true;
      if (infoStrip) infoStrip.hidden = true;
      if (emptyEl) emptyEl.hidden = viewOnly;
      return;
    }

    sec.hidden = false;
    if (emptyEl) emptyEl.hidden = true;
    rowsWrap.textContent = '';
    rowsWrap.hidden = !hasRows;

    const makeIconBadge = (paths, extraCircle = null) => {
      const span = document.createElement('span');
      span.className = 'biz-contact-row__icon';
      span.setAttribute('aria-hidden', 'true');
      const svg = createSvgEl('svg', {
        viewBox: '0 0 24 24',
        width: '17',
        height: '17',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.9',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      });
      paths.forEach((d) => svg.appendChild(createSvgEl('path', { d })));
      if (extraCircle) svg.appendChild(createSvgEl('circle', extraCircle));
      span.appendChild(svg);
      return span;
    };

    const makeCopyPill = (textToCopy, toastLabel, ariaLabel) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'biz-contact-pill';
      btn.textContent = 'Copy';
      btn.setAttribute('aria-label', ariaLabel);
      btn.addEventListener('click', async () => {
        const ok = await copySafe(textToCopy);
        if (ok) {
          btn.textContent = 'Copied ✓';
          btn.classList.add('is-copied');
          window.setTimeout(() => {
            if (btn.isConnected) {
              btn.textContent = 'Copy';
              btn.classList.remove('is-copied');
            }
          }, 1800);
          showToast(toastLabel);
        } else {
          showToast('Please select and copy manually.');
        }
      });
      return btn;
    };

    // Multi-number Call / Copy rows
    contacts.forEach((entry) => {
      const row = document.createElement('div');
      row.className = 'biz-contact-row';

      const main = document.createElement('div');
      main.className = 'biz-contact-row__main';
      main.appendChild(makeIconBadge([
        'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z',
      ]));

      const copy = document.createElement('div');
      copy.className = 'biz-contact-row__copy';
      const valEl = document.createElement('span');
      valEl.className = 'biz-contact-row__value is-tabular';
      valEl.textContent = entry.number;
      const lblEl = document.createElement('span');
      lblEl.className = 'biz-contact-row__label';
      lblEl.textContent = entry.label || 'Phone';
      copy.append(valEl, lblEl);
      main.appendChild(copy);

      const actions = document.createElement('div');
      actions.className = 'biz-contact-row__actions';
      const tel = sanitizePhoneForTel(entry.number);
      if (tel) {
        const callLink = document.createElement('a');
        callLink.className = 'biz-contact-pill is-accent';
        callLink.href = `tel:${tel}`;
        callLink.textContent = 'Call';
        callLink.setAttribute('aria-label', `Call ${entry.label || entry.number}`);
        actions.appendChild(callLink);
      }
      actions.appendChild(makeCopyPill(entry.number, 'Number copied!', `Copy ${entry.number}`));

      row.append(main, actions);
      rowsWrap.appendChild(row);
    });

    // Business Email Row
    if (email) {
      const row = document.createElement('div');
      row.className = 'biz-contact-row';

      const main = document.createElement('div');
      main.className = 'biz-contact-row__main';
      main.appendChild(makeIconBadge([
        'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
        'm22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7',
      ]));
      const copy = document.createElement('div');
      copy.className = 'biz-contact-row__copy';
      const valEl = document.createElement('span');
      valEl.className = 'biz-contact-row__value is-email';
      valEl.textContent = email;
      const lblEl = document.createElement('span');
      lblEl.className = 'biz-contact-row__label';
      lblEl.textContent = 'Business Email';
      copy.append(valEl, lblEl);
      main.appendChild(copy);

      const actions = document.createElement('div');
      actions.className = 'biz-contact-row__actions';
      const mailLink = document.createElement('a');
      mailLink.className = 'biz-contact-pill is-accent';
      mailLink.href = `mailto:${encodeURIComponent(email)}`;
      mailLink.textContent = 'Email';
      mailLink.setAttribute('aria-label', `Email ${email}`);
      actions.appendChild(mailLink);
      actions.appendChild(makeCopyPill(email, 'Email copied!', `Copy ${email}`));

      row.append(main, actions);
      rowsWrap.appendChild(row);
    }

    // Official Website Row
    if (website) {
      const row = document.createElement('div');
      row.className = 'biz-contact-row';

      const main = document.createElement('div');
      main.className = 'biz-contact-row__main';
      main.appendChild(makeIconBadge([
        'M3 12h18',
        'M12 3a15 15 0 0 1 0 18',
        'M12 3a15 15 0 0 0 0 18',
      ], { cx: '12', cy: '12', r: '9' }));
      const copy = document.createElement('div');
      copy.className = 'biz-contact-row__copy';
      const valEl = document.createElement('span');
      valEl.className = 'biz-contact-row__value';
      valEl.textContent = formatDisplayHost(website);
      const lblEl = document.createElement('span');
      lblEl.className = 'biz-contact-row__label';
      lblEl.textContent = 'Official Website';
      copy.append(valEl, lblEl);
      main.appendChild(copy);

      const actions = document.createElement('div');
      actions.className = 'biz-contact-row__actions';
      const openLink = document.createElement('a');
      openLink.className = 'biz-contact-pill is-accent';
      openLink.href = website;
      openLink.target = '_blank';
      openLink.rel = 'noopener noreferrer';
      openLink.textContent = 'Open ↗';
      openLink.setAttribute('aria-label', `Open ${formatDisplayHost(website)} in a new tab`);
      actions.appendChild(openLink);

      row.append(main, actions);
      rowsWrap.appendChild(row);
    }

    // Merged Bottom 2-Column Sub-Strip (Location & Store Hours)
    if (infoStrip) {
      const hasLoc = Boolean(address);
      const hasHrs = Boolean(storeHours);
      infoStrip.hidden = !hasStrip;
      infoStrip.classList.toggle('is-single-tile', (hasLoc ? 1 : 0) + (hasHrs ? 1 : 0) === 1);

      if (locTile && locVal) {
        locTile.hidden = !hasLoc;
        locVal.textContent = address;
        if (mapsLink) {
          mapsLink.hidden = !mapsUrl;
          if (mapsUrl) mapsLink.href = mapsUrl;
        }
      }

      if (hrsTile && hrsVal) {
        hrsTile.hidden = !hasHrs;
        const parts = storeHours.split(/\s*[·|]\s*/);
        if (parts.length >= 2) {
          hrsVal.textContent = parts[0];
          if (hrsSub) {
            hrsSub.textContent = parts.slice(1).join(' · ');
            hrsSub.hidden = false;
          }
        } else {
          hrsVal.textContent = storeHours;
          if (hrsSub) hrsSub.hidden = true;
        }
      }
    }
  };

  /* ------------------------------------------------------------------------
     3. Visual Signature Menu / Services (#business-services)
     ------------------------------------------------------------------------ */
  const handleServiceInquiry = async (service) => {
    if (!currentMeta) return;
    const bizName = currentMeta.businessName || $('hero-title')?.textContent?.trim() || 'there';
    const message = `Hi ${bizName}! I'd like to inquire about: ${service.name} (${service.price}).`;
    const bookingUrl = sanitizeUrl(currentMeta.bookingUrl, true);
    const email = (currentMeta.email || '').trim();
    const tel = sanitizePhoneForTel(currentMeta.phone);

    if (bookingUrl) {
      if (isMessengerOrWhatsApp(bookingUrl)) {
        const copied = await copySafe(message);
        window.open(appendTextQuery(bookingUrl, message), '_blank', 'noopener,noreferrer');
        showToast(copied ? 'Opening chat with inquiry copied!' : 'Opening chat...');
        return;
      }
      if (/^https?:/i.test(bookingUrl)) {
        await copySafe(message);
        showToast('Inquiry copied — paste in chat!');
        window.open(bookingUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      window.location.href = bookingUrl;
      return;
    }

    if (email) {
      window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Inquiry: ${service.name}`)}&body=${encodeURIComponent(message)}`;
      return;
    }

    if (tel) {
      window.location.href = `tel:${tel}`;
      return;
    }

    if (!isViewMode()) {
      openBusinessModal('info', $('open-biz-services-btn'));
      showToast('Add a Booking / Messenger URL, email, or phone to enable inquiries.');
    }
  };

  const renderServicesCard = (meta) => {
    const sec = $('business-services');
    const titleEl = $('biz-services-title');
    const countEl = $('biz-services-count');
    const editLabel = $('biz-services-edit-label');
    const catsEl = $('biz-services-cats');
    const listEl = $('biz-services-list');
    const toggleBtn = $('biz-services-toggle');
    const emptyEl = $('biz-services-empty');
    if (!sec || !listEl) return;

    const services = Array.isArray(meta.services) ? meta.services : [];
    const viewOnly = isViewMode();
    const canInquire = hasAnyInquiryChannel(meta) || !viewOnly;

    if (titleEl) titleEl.textContent = meta.servicesTitle || 'Signature Menu & Services';
    if (countEl) countEl.textContent = String(services.length);
    if (editLabel) editLabel.textContent = services.length > 0 ? 'Edit' : '+ Add';

    if (services.length === 0) {
      sec.hidden = viewOnly;
      listEl.textContent = '';
      if (catsEl) { catsEl.textContent = ''; catsEl.hidden = true; }
      if (toggleBtn) toggleBtn.hidden = true;
      if (emptyEl) emptyEl.hidden = viewOnly;
      return;
    }

    sec.hidden = false;
    if (emptyEl) emptyEl.hidden = true;

    const uniqueCats = [];
    const seen = new Set();
    services.forEach((s) => {
      const cat = (s.category || '').trim();
      if (cat && !seen.has(cat.toLowerCase())) {
        seen.add(cat.toLowerCase());
        uniqueCats.push(cat);
      }
    });

    if (activeCategory !== 'All' && !uniqueCats.some((c) => c.toLowerCase() === activeCategory.toLowerCase())) {
      activeCategory = 'All';
    }

    if (catsEl) {
      catsEl.textContent = '';
      if (uniqueCats.length >= 2) {
        ['All', ...uniqueCats].forEach((cat) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'biz-cat-chip';
          btn.setAttribute('role', 'tab');
          const active = cat.toLowerCase() === activeCategory.toLowerCase();
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', String(active));
          btn.textContent = cat;
          btn.addEventListener('click', () => {
            activeCategory = cat;
            isServicesExpanded = false;
            renderServicesCard(currentMeta);
          });
          catsEl.appendChild(btn);
        });
        catsEl.hidden = false;
      } else {
        catsEl.hidden = true;
      }
    }

    const filtered = activeCategory === 'All'
      ? services
      : services.filter((s) => (s.category || '').trim().toLowerCase() === activeCategory.toLowerCase());

    const visibleItems = (!isServicesExpanded && filtered.length > COLLAPSE_LIMIT)
      ? filtered.slice(0, COLLAPSE_LIMIT)
      : filtered;

    listEl.textContent = '';
    listEl.classList.toggle('is-single-item', visibleItems.length === 1);

    visibleItems.forEach((service) => {
      const hasThumb = Boolean(service.imageUrl);
      const card = document.createElement('article');
      card.className = hasThumb ? 'biz-service-item has-thumb' : 'biz-service-item';

      if (hasThumb) {
        const thumb = document.createElement('img');
        thumb.className = 'biz-service-thumb';
        thumb.src = service.imageUrl;
        thumb.alt = service.name;
        thumb.loading = 'lazy';
        thumb.decoding = 'async';
        thumb.addEventListener('error', () => {
          thumb.remove();
          card.classList.remove('has-thumb');
        });
        card.appendChild(thumb);
      }

      const body = document.createElement('div');
      body.className = 'biz-service-body';

      const topRow = document.createElement('div');
      topRow.className = 'biz-service-top';

      const nameWrap = document.createElement('div');
      nameWrap.className = 'biz-service-name-wrap';

      const nameEl = document.createElement('h3');
      nameEl.className = 'biz-service-name';
      nameEl.textContent = service.name;
      nameWrap.appendChild(nameEl);

      if (service.badge) {
        const badgeEl = document.createElement('span');
        badgeEl.className = 'biz-service-badge';
        badgeEl.textContent = service.badge;
        nameWrap.appendChild(badgeEl);
      }

      const priceEl = document.createElement('span');
      priceEl.className = 'biz-service-price';
      priceEl.textContent = service.price;
      topRow.append(nameWrap, priceEl);
      body.appendChild(topRow);

      // Clean editorial copy — defensively strip any legacy "Description:" or "Category:" prefixes
      const cleanDesc = stripRawLabelPrefix(service.description, 'description');
      const cleanCat = stripRawLabelPrefix(service.category, 'category');
      if (cleanDesc) {
        const descEl = document.createElement('p');
        descEl.className = 'biz-service-desc';
        descEl.textContent = cleanDesc;
        body.appendChild(descEl);
      }

      if (cleanCat || canInquire) {
        const bottomRow = document.createElement('div');
        bottomRow.className = 'biz-service-bottom';

        const catSlot = document.createElement('span');
        catSlot.className = 'biz-service-cat-pill';
        if (cleanCat) {
          catSlot.textContent = cleanCat;
        } else {
          catSlot.hidden = true;
        }
        bottomRow.appendChild(catSlot);

        if (canInquire) {
          const inquireBtn = document.createElement('button');
          inquireBtn.type = 'button';
          inquireBtn.className = 'biz-service-inquire';
          inquireBtn.textContent = 'Order / Inquire →';
          inquireBtn.setAttribute('aria-label', `Inquire about ${service.name} (${service.price})`);
          inquireBtn.addEventListener('click', () => handleServiceInquiry(service));
          bottomRow.appendChild(inquireBtn);
        }

        body.appendChild(bottomRow);
      }

      card.appendChild(body);
      listEl.appendChild(card);
    });

    if (toggleBtn) {
      if (filtered.length > COLLAPSE_LIMIT) {
        toggleBtn.hidden = false;
        toggleBtn.setAttribute('aria-expanded', String(isServicesExpanded));
        toggleBtn.textContent = isServicesExpanded ? 'Show less' : `View all ${filtered.length} items`;
      } else {
        toggleBtn.hidden = true;
      }
    }
  };

  /* ------------------------------------------------------------------------
     4. Apple Wallet-Style Brand-Colored Digital Payment Wallet (#business-payments)
     ------------------------------------------------------------------------ */
  const openQrModal = (acc, triggerEl) => {
    const modal = $('biz-qr-modal');
    const backdrop = $('biz-qr-backdrop');
    if (!modal || !backdrop || !acc?.qrUrl) return;
    activeQrAccount = acc;
    lastQrTriggerEl = triggerEl || document.activeElement;

    const title = getAccountTitle(acc);
    if ($('biz-qr-modal-badge')) $('biz-qr-modal-badge').dataset.provider = acc.provider;
    if ($('biz-qr-modal-title')) $('biz-qr-modal-title').textContent = title;
    if ($('biz-qr-modal-img')) {
      $('biz-qr-modal-img').src = acc.qrUrl;
      $('biz-qr-modal-img').alt = `${title} payment QR code`;
    }
    if ($('biz-qr-modal-name')) {
      $('biz-qr-modal-name').textContent = acc.accountName || title;
      $('biz-qr-modal-name').hidden = !(acc.accountName || title);
    }
    if ($('biz-qr-modal-number')) {
      $('biz-qr-modal-number').textContent = acc.accountNumber || '';
      $('biz-qr-modal-number').hidden = !acc.accountNumber;
    }
    if ($('biz-qr-modal-copy-btn')) {
      $('biz-qr-modal-copy-btn').hidden = !acc.accountNumber;
    }
    if ($('biz-qr-modal-note')) {
      $('biz-qr-modal-note').textContent = acc.note || '';
      $('biz-qr-modal-note').hidden = !acc.note;
    }

    backdrop.hidden = false;
    modal.hidden = false;
    document.dispatchEvent(new CustomEvent('profile:close-dock'));
    window.requestAnimationFrame(() => {
      backdrop.classList.add('is-open');
      modal.classList.add('is-open');
    });
  };

  const closeQrModal = () => {
    const modal = $('biz-qr-modal');
    const backdrop = $('biz-qr-backdrop');
    if (!modal || !backdrop || modal.hidden) return;
    modal.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    document.dispatchEvent(new CustomEvent('profile:open-dock'));
    window.setTimeout(() => {
      modal.hidden = true;
      backdrop.hidden = true;
      if (lastQrTriggerEl && typeof lastQrTriggerEl.focus === 'function') {
        lastQrTriggerEl.focus();
      }
    }, 180);
  };

  const clearWalletTimers = () => {
    walletActiveTimers.forEach((id) => window.clearTimeout(id));
    walletActiveTimers.clear();
  };

  const getWalletHeadroomPx = (total) => {
    if (total <= 1) return 0;
    if (total === 2) return 24;
    if (total === 3) return 42;
    if (total === 4) return 56;
    return 68;
  };

  const syncWalletStageHeight = () => {
    if (!walletStageEl || !walletCardEls.length) return;
    let maxH = 0;
    walletCardEls.forEach((el) => {
      const h = el.scrollHeight || el.offsetHeight || 0;
      if (h > maxH) maxH = h;
    });
    if (maxH > 0) {
      walletStageEl.style.height = `${Math.ceil(maxH)}px`;
    }
  };

  const pulseWalletShadow = () => {
    if (!walletShadowEl || walletReducedQuery.matches) return;
    walletShadowEl.classList.remove('is-pulsing');
    void walletShadowEl.offsetWidth;
    walletShadowEl.classList.add('is-pulsing');
  };

  const syncWalletTabsAndDots = () => {
    const tabsEl = $('biz-wallet-tabs');
    if (tabsEl) {
      Array.from(tabsEl.children).forEach((btn, idx) => {
        const active = idx === activeWalletIdx;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }
    if (walletDotsEl) {
      Array.from(walletDotsEl.children).forEach((dot, idx) => {
        const active = idx === activeWalletIdx;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-current', active ? 'true' : 'false');
      });
    }
    if (walletShadowEl && walletAccountsRef[activeWalletIdx]) {
      walletShadowEl.dataset.provider = walletAccountsRef[activeWalletIdx].provider;
    }
  };

  const syncWalletDepths = ({ skipCardEl = null } = {}) => {
    const total = walletCardEls.length;
    if (total === 0) return;

    walletCardEls.forEach((cardEl, idx) => {
      if (cardEl === skipCardEl) return;
      const depth = (idx - activeWalletIdx + total) % total;
      const depthAttr = depth >= 4 ? (depth >= 5 ? 'hidden' : '4') : String(depth);
      cardEl.dataset.depth = depthAttr;
      cardEl.classList.toggle('is-front', depth === 0);
      cardEl.setAttribute('aria-hidden', 'false');

      // Keep inner buttons only clickable/focusable when card is on top
      cardEl.querySelectorAll('button, a').forEach((ctrl) => {
        ctrl.tabIndex = depth === 0 ? 0 : -1;
      });
      cardEl.tabIndex = depth > 0 && depth <= 4 ? 0 : -1;
      if (depth > 0 && depth <= 4) {
        const acc = walletAccountsRef[idx];
        cardEl.setAttribute('role', 'button');
        cardEl.setAttribute('aria-label', `Bring ${getAccountTitle(acc)} card to front`);
      } else {
        cardEl.removeAttribute('role');
        cardEl.removeAttribute('aria-label');
      }
    });

    syncWalletTabsAndDots();
  };

  const finishCardTransition = (cardEl, targetIdxForDepth, animClass) => {
    cardEl.classList.remove(animClass);
    cardEl.classList.remove('is-animating');
    const total = walletCardEls.length;
    if (!total) return;
    cardEl.classList.add('no-transition');
    const depth = (targetIdxForDepth - activeWalletIdx + total) % total;
    cardEl.dataset.depth = depth >= 4 ? (depth >= 5 ? 'hidden' : '4') : String(depth);
    cardEl.classList.toggle('is-front', depth === 0);
    void cardEl.offsetWidth;
    cardEl.classList.remove('no-transition');
    syncWalletDepths();
  };

  const stepWalletForward = (token, explicitTargetIdx = null) => {
    if (token !== walletRiffleToken) return;
    const total = walletCardEls.length;
    if (total < 2) return;

    const outIdx = activeWalletIdx;
    const outCard = walletCardEls[outIdx];
    const nextIdx = explicitTargetIdx !== null ? explicitTargetIdx : (activeWalletIdx + 1) % total;

    if (walletReducedQuery.matches) {
      activeWalletIdx = nextIdx;
      syncWalletDepths();
      const frontCard = walletCardEls[activeWalletIdx];
      if (frontCard) {
        frontCard.classList.remove('is-reduced-swap');
        void frontCard.offsetWidth;
        frontCard.classList.add('is-reduced-swap');
      }
      return;
    }

    // Clear any stale fold class on the outgoing card
    outCard.classList.remove('is-rising-in', 'is-folding-out', 'no-transition');
    void outCard.offsetWidth;
    outCard.classList.add('is-animating', 'is-folding-out');
    outCard.dataset.depth = '0';

    activeWalletIdx = nextIdx;
    syncWalletDepths({ skipCardEl: outCard });
    pulseWalletShadow();

    let done = false;
    const complete = () => {
      if (done) return;
      done = true;
      outCard.removeEventListener('animationend', onAnimEnd);
      finishCardTransition(outCard, outIdx, 'is-folding-out');
    };
    const onAnimEnd = (e) => {
      if (e.target === outCard) complete();
    };
    outCard.addEventListener('animationend', onAnimEnd);
    const tid = window.setTimeout(complete, 490);
    walletActiveTimers.add(tid);
  };

  const stepWalletBackward = (token) => {
    if (token !== walletRiffleToken) return;
    const total = walletCardEls.length;
    if (total < 2) return;

    const nextIdx = (activeWalletIdx - 1 + total) % total;
    const inCard = walletCardEls[nextIdx];

    if (walletReducedQuery.matches) {
      activeWalletIdx = nextIdx;
      syncWalletDepths();
      return;
    }

    inCard.classList.remove('is-folding-out', 'is-rising-in', 'no-transition');
    inCard.dataset.depth = '0';
    void inCard.offsetWidth;
    inCard.classList.add('is-animating', 'is-rising-in');

    activeWalletIdx = nextIdx;
    syncWalletDepths({ skipCardEl: inCard });
    pulseWalletShadow();

    let done = false;
    const complete = () => {
      if (done) return;
      done = true;
      inCard.removeEventListener('animationend', onAnimEnd);
      finishCardTransition(inCard, nextIdx, 'is-rising-in');
    };
    const onAnimEnd = (e) => {
      if (e.target === inCard) complete();
    };
    inCard.addEventListener('animationend', onAnimEnd);
    const tid = window.setTimeout(complete, 470);
    walletActiveTimers.add(tid);
  };

  const switchWalletTo = (targetIdx) => {
    const total = walletCardEls.length;
    if (total < 2) return;
    const clampedTarget = ((targetIdx % total) + total) % total;
    if (clampedTarget === activeWalletIdx) return;

    walletRiffleToken += 1;
    const token = walletRiffleToken;
    clearWalletTimers();

    // Clean any in-flight animation classes before starting a fresh transition/riffle
    walletCardEls.forEach((c) => c.classList.remove('is-folding-out', 'is-rising-in', 'is-animating', 'no-transition'));
    syncWalletDepths();

    const forwardSteps = (clampedTarget - activeWalletIdx + total) % total;
    const backwardSteps = (activeWalletIdx - clampedTarget + total) % total;

    if (walletReducedQuery.matches) {
      stepWalletForward(token, clampedTarget);
      return;
    }

    // Smooth reverse hinge-up when stepping 1 card backward on a 3+ card deck
    if (backwardSteps === 1 && total >= 3) {
      stepWalletBackward(token);
      return;
    }

    // Multi-card rapid riffle cascade (110ms stagger for 2..4 steps)
    if (forwardSteps >= 2 && forwardSteps <= 4) {
      for (let step = 0; step < forwardSteps; step += 1) {
        const tid = window.setTimeout(() => {
          stepWalletForward(token);
        }, step * 110);
        walletActiveTimers.add(tid);
      }
      return;
    }

    // 1 step forward OR jump > 4 steps: single clean Rolodex fold straight to target
    stepWalletForward(token, forwardSteps === 1 ? null : clampedTarget);
  };

  const buildWalletCardNode = (acc, idx, viewOnly) => {
    const brand = getBrand(acc.provider);
    const title = getAccountTitle(acc);

    const cardEl = document.createElement('article');
    cardEl.className = 'wallet-card';
    cardEl.dataset.provider = acc.provider;
    cardEl.dataset.walletIndex = String(idx);

    // Compact legible top lip strip shown strictly on peeking back cards
    const peekStrip = document.createElement('div');
    peekStrip.className = 'wallet-peek-strip';
    peekStrip.setAttribute('aria-hidden', 'true');
    const peekMark = document.createElement('span');
    peekMark.className = 'wallet-peek-mark';
    peekMark.textContent = brand.mark;
    const peekName = document.createElement('span');
    peekName.className = 'wallet-peek-name';
    peekName.textContent = title;
    peekStrip.append(peekMark, peekName);
    cardEl.appendChild(peekStrip);

    // Inner front content wrapper (kept crisp on front card, dimmed smoothly behind)
    const content = document.createElement('div');
    content.className = 'wallet-card__content';

    // Top row: brand logo badge + NFC wave
    const topRow = document.createElement('div');
    topRow.className = 'wallet-card__top';

    const badge = document.createElement('span');
    badge.className = 'wallet-brand-badge';
    const mark = document.createElement('span');
    mark.className = 'wallet-brand-badge__mark';
    mark.textContent = brand.mark;
    const badgeName = document.createElement('span');
    badgeName.textContent = title;
    badge.append(mark, badgeName);

    const nfcWrap = document.createElement('span');
    nfcWrap.className = 'wallet-card__nfc';
    nfcWrap.appendChild(createNfcWaveSvg());

    topRow.append(badge, nfcWrap);
    content.appendChild(topRow);

    const hasNumber = Boolean(acc.accountNumber);
    const subParts = [acc.accountName, acc.note].filter(Boolean);
    const hasSub = subParts.length > 0;
    const hasQr = Boolean(acc.qrUrl);

    if (!hasNumber && hasQr) {
      cardEl.classList.add('wallet-card--qr-only');
    }

    // Middle row: adaptively render ONLY filled fields (no empty number/Copy or stray separators)
    if (hasNumber || hasSub) {
      const midRow = document.createElement('div');
      midRow.className = 'wallet-card__mid';

      const numCol = document.createElement('div');
      numCol.className = 'wallet-card__info';

      if (hasNumber) {
        const numEl = document.createElement('div');
        numEl.className = 'wallet-card__number';
        numEl.textContent = acc.accountNumber;
        numCol.appendChild(numEl);
      }

      if (hasSub) {
        const subEl = document.createElement('div');
        subEl.className = hasNumber
          ? 'wallet-card__holder'
          : 'wallet-card__holder wallet-card__holder--lead';
        subEl.textContent = subParts.join(' · ');
        numCol.appendChild(subEl);
      }

      midRow.appendChild(numCol);

      if (hasNumber) {
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'wallet-copy-btn';
        copyBtn.textContent = 'Copy';
        copyBtn.setAttribute('aria-label', `Copy ${title} account number`);
        copyBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          if (cardEl.dataset.depth !== '0') {
            switchWalletTo(idx);
            return;
          }
          const ok = await copySafe(acc.accountNumber);
          if (ok) {
            copyBtn.textContent = 'Copied ✓';
            copyBtn.classList.add('is-copied');
            window.setTimeout(() => {
              if (copyBtn.isConnected) {
                copyBtn.textContent = 'Copy';
                copyBtn.classList.remove('is-copied');
              }
            }, 1800);
            showToast(`${title} account copied!`);
          } else {
            showToast('Please select and copy manually.');
          }
        });
        midRow.appendChild(copyBtn);
      }

      content.appendChild(midRow);
    }

    // Bottom strip: render strictly when a QR image is attached (zero dead buttons on number-only cards)
    if (hasQr) {
      const botRow = document.createElement('div');
      botRow.className = 'wallet-card__bottom';

      const qrPassBtn = document.createElement('button');
      qrPassBtn.type = 'button';
      qrPassBtn.className = 'wallet-qr-pass-btn';
      qrPassBtn.textContent = 'Show Full QR Pass ↻';
      qrPassBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (cardEl.dataset.depth !== '0') {
          switchWalletTo(idx);
          return;
        }
        openQrModal(acc, qrPassBtn);
      });
      botRow.appendChild(qrPassBtn);

      const qrThumbBtn = document.createElement('button');
      qrThumbBtn.type = 'button';
      qrThumbBtn.className = 'wallet-qr-thumb';
      qrThumbBtn.setAttribute('aria-label', `Open full ${title} QR scanner pass`);
      const thumbImg = document.createElement('img');
      thumbImg.src = acc.qrUrl;
      thumbImg.alt = '';
      thumbImg.loading = 'lazy';
      thumbImg.decoding = 'async';
      thumbImg.addEventListener('error', () => {
        thumbImg.remove();
        qrThumbBtn.appendChild(createQrGlyphSvg());
      });
      qrThumbBtn.appendChild(thumbImg);
      qrThumbBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (cardEl.dataset.depth !== '0') {
          switchWalletTo(idx);
          return;
        }
        openQrModal(acc, qrThumbBtn);
      });
      botRow.appendChild(qrThumbBtn);

      content.appendChild(botRow);
    }

    cardEl.appendChild(content);

    // Click or Enter/Space on peeking back card brings it smoothly to front
    cardEl.addEventListener('click', (e) => {
      if (e.target.closest('button, a')) return;
      if (cardEl.dataset.depth !== '0') {
        switchWalletTo(idx);
      }
    });
    cardEl.addEventListener('keydown', (e) => {
      if (cardEl.dataset.depth === '0') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        switchWalletTo(idx);
      }
    });

    return cardEl;
  };

  const renderWalletCard = (meta, { forceRebuild = false } = {}) => {
    const sec = $('business-payments');
    const wrap = $('biz-wallet-wrap');
    const tabsEl = $('biz-wallet-tabs');
    const deckEl = $('biz-wallet-deck');
    const countEl = $('biz-payments-count');
    const editLabel = $('biz-payments-edit-label');
    const emptyEl = $('biz-payments-empty');
    if (!sec || !tabsEl || !deckEl) return;

    const accounts = Array.isArray(meta.paymentAccounts) ? meta.paymentAccounts : [];
    const viewOnly = isViewMode();

    if (countEl) {
      countEl.textContent = String(accounts.length);
      countEl.hidden = accounts.length === 0;
    }
    if (editLabel) editLabel.textContent = accounts.length > 0 ? '+ Add / Edit' : '+ Add Card';

    if (accounts.length === 0) {
      walletRiffleToken += 1;
      clearWalletTimers();
      walletCardEls = [];
      walletAccountsRef = [];
      walletCardsSignature = '';
      sec.hidden = viewOnly;
      if (wrap) wrap.hidden = true;
      if (emptyEl) emptyEl.hidden = viewOnly;
      return;
    }

    sec.hidden = false;
    if (emptyEl) emptyEl.hidden = true;
    if (wrap) wrap.hidden = false;

    if (activeWalletIdx >= accounts.length) activeWalletIdx = 0;

    // Provider switcher pills row (triggers 3D Rolodex flip / riffle)
    tabsEl.textContent = '';
    tabsEl.hidden = accounts.length < 2;
    accounts.forEach((acc, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wallet-tab-pill';
      btn.dataset.provider = acc.provider;
      btn.setAttribute('role', 'tab');
      const active = idx === activeWalletIdx;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));

      const dot = document.createElement('span');
      dot.className = 'wallet-brand-dot';
      dot.setAttribute('aria-hidden', 'true');

      const txt = document.createElement('span');
      txt.textContent = getAccountTitle(acc);

      btn.append(dot, txt);
      btn.addEventListener('click', () => switchWalletTo(idx));
      tabsEl.appendChild(btn);
    });

    const nextSig = `${viewOnly ? 'v' : 'e'}|` + accounts
      .map((a) => `${a.id}:${a.provider}:${a.customLabel}:${a.accountNumber}:${a.accountName}:${a.note}:${a.qrUrl ? `${a.qrUrl.length}:${a.qrUrl.slice(-40)}` : ''}`)
      .join('|');

    if (!forceRebuild && nextSig === walletCardsSignature && walletCardEls.length === accounts.length) {
      syncWalletDepths();
      syncWalletStageHeight();
      return;
    }

    walletRiffleToken += 1;
    clearWalletTimers();
    walletCardsSignature = nextSig;
    walletAccountsRef = accounts;

    deckEl.textContent = '';
    deckEl.dataset.cardCount = String(accounts.length);
    deckEl.style.paddingTop = `${getWalletHeadroomPx(accounts.length)}px`;

    walletStageEl = document.createElement('div');
    walletStageEl.className = 'wallet-stage';
    walletCardEls = accounts.map((acc, idx) => {
      const node = buildWalletCardNode(acc, idx, viewOnly);
      walletStageEl.appendChild(node);
      return node;
    });
    deckEl.appendChild(walletStageEl);

    // Grounded ambient brand-tinted floor shadow beneath front card
    walletShadowEl = document.createElement('div');
    walletShadowEl.className = 'wallet-floor-shadow';
    walletShadowEl.dataset.provider = accounts[activeWalletIdx].provider;
    walletShadowEl.setAttribute('aria-hidden', 'true');
    deckEl.appendChild(walletShadowEl);

    // Minimal clickable pagination dots (total >= 2)
    walletDotsEl = null;
    if (accounts.length >= 2) {
      walletDotsEl = document.createElement('div');
      walletDotsEl.className = 'wallet-dots';
      walletDotsEl.setAttribute('role', 'group');
      walletDotsEl.setAttribute('aria-label', 'Payment card pagination');
      accounts.forEach((acc, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'wallet-dot';
        dot.setAttribute('aria-label', `Show ${getAccountTitle(acc)} card`);
        dot.addEventListener('click', () => switchWalletTo(idx));
        walletDotsEl.appendChild(dot);
      });
      deckEl.appendChild(walletDotsEl);
    }

    // Mobile vertical swipe support (ignores buttons/links inside card)
    let wTouchStartY = 0;
    let wTouchStartX = 0;
    let wTouchOk = false;
    walletStageEl.addEventListener('touchstart', (e) => {
      if (walletCardEls.length < 2 || e.touches.length !== 1) return;
      if (e.target.closest('button, a, .wallet-copy-btn, .wallet-qr-pass-btn, .wallet-qr-thumb, .wallet-add-qr-btn')) {
        wTouchOk = false;
        return;
      }
      wTouchOk = true;
      wTouchStartY = e.touches[0].clientY;
      wTouchStartX = e.touches[0].clientX;
    }, { passive: true });
    walletStageEl.addEventListener('touchend', (e) => {
      if (!wTouchOk || !e.changedTouches.length || walletCardEls.length < 2) return;
      wTouchOk = false;
      const dy = e.changedTouches[0].clientY - wTouchStartY;
      const dx = e.changedTouches[0].clientX - wTouchStartX;
      if (Math.abs(dy) >= 36 && Math.abs(dy) > Math.abs(dx)) {
        if (dy > 0) {
          switchWalletTo((activeWalletIdx + 1) % walletCardEls.length);
        } else {
          switchWalletTo((activeWalletIdx - 1 + walletCardEls.length) % walletCardEls.length);
        }
      }
    }, { passive: true });

    // Single-card subtle 3D desktop hover tilt
    if (accounts.length === 1 && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const soloCard = walletCardEls[0];
      walletStageEl.addEventListener('pointermove', (e) => {
        if (walletReducedQuery.matches) return;
        const rect = walletStageEl.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        soloCard.style.transform = `translate3d(0,0,0) rotateX(${(-ny * 8).toFixed(2)}deg) rotateY(${(nx * 10).toFixed(2)}deg)`;
      });
      walletStageEl.addEventListener('pointerleave', () => {
        soloCard.style.transform = '';
      });
    }

    syncWalletDepths();
    window.requestAnimationFrame(syncWalletStageHeight);
  };

  /* ------------------------------------------------------------------------
     Desktop Empty-Column Collapse & Subtle Staggered Reveal
     ------------------------------------------------------------------------ */
  const syncDesktopGridCollapse = () => {
    const grid = $('biz-bento-grid');
    if (!grid) return;
    const leftEmpty = Boolean($('business-services')?.hidden) && Boolean($('socials')?.hidden);
    const rightEmpty = Boolean($('business-contact')?.hidden) && Boolean($('business-payments')?.hidden);
    grid.classList.toggle('is-single-col', leftEmpty || rightEmpty);
  };

  const initStaggeredReveal = () => {
    const targets = document.querySelectorAll('.biz-reveal');
    if (!targets.length) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
    );
    targets.forEach((el) => revealObserver.observe(el));
  };

  const emitBusinessRendered = () => {
    syncDesktopGridCollapse();
    try {
      window.dispatchEvent(new CustomEvent('mn:business-rendered', {
        detail: {
          hasServices: !($('business-services')?.hidden),
          hasPayments: !($('business-payments')?.hidden),
          hasMoments: !($('moments')?.hidden),
          hasSocials: !($('socials')?.hidden),
          profileType,
        },
      }));
    } catch {
      // Ignore
    }
  };

  const renderAllBusiness = (meta) => {
    currentMeta = meta;
    if (profileType !== 'business') return;
    renderBusinessHero(meta);
    renderContactCard(meta);
    renderServicesCard(meta);
    renderWalletCard(meta);
    initStaggeredReveal();
    emitBusinessRendered();
  };

  /* ------------------------------------------------------------------------
     3-Tab Business Editor Modal (#business-modal)
     ------------------------------------------------------------------------ */
  const setModalTab = (tabKey) => {
    activeTab = tabKey === 'services' || tabKey === 'payments' ? tabKey : 'info';
    [
      { key: 'info', btn: $('biz-tab-info'), panel: $('biz-panel-info') },
      { key: 'services', btn: $('biz-tab-services'), panel: $('biz-panel-services') },
      { key: 'payments', btn: $('biz-tab-payments'), panel: $('biz-panel-payments') },
    ].forEach((t) => {
      const active = t.key === activeTab;
      if (t.btn) {
        t.btn.classList.toggle('is-active', active);
        t.btn.setAttribute('aria-selected', String(active));
      }
      if (t.panel) t.panel.hidden = !active;
    });
  };

  const SVC_CROP_OPTIONS = {
    title: 'Adjust Item Photo',
    mask: 'rect',
    aspectPresets: [{ id: 'square', label: 'Square 1:1', ratio: 1 }],
    defaultPresetId: 'square',
    outputMaxWidth: 500,
    outputQuality: 0.85,
  };

  const QR_CROP_OPTIONS = {
    title: 'Adjust Payment QR',
    mask: 'rect',
    aspectPresets: [
      { id: 'square', label: 'Square 1:1', ratio: 1 },
      { id: 'portrait', label: 'Portrait 3:4', ratio: 3 / 4 },
    ],
    defaultPresetId: 'square',
    outputMaxWidth: 900,
    outputQuality: 0.92,
  };

  const setDraftServicePreview = (url, isObjectUrl = false) => {
    if (draftServiceObjectUrl && draftServiceObjectUrl !== url) {
      URL.revokeObjectURL(draftServiceObjectUrl);
      draftServiceObjectUrl = '';
    }
    draftServicePhotoUrl = url || '';
    if (isObjectUrl && url) draftServiceObjectUrl = url;
  };

  const syncServiceThumbPreview = () => {
    const img = $('biz-svc-photo-preview');
    const cropBtn = $('biz-svc-crop-btn');
    const clearBtn = $('biz-svc-photo-clear-btn');
    const labelEl = $('biz-svc-photo-label');
    const hasPhoto = Boolean(draftServicePhotoUrl);
    if (img) {
      if (hasPhoto) {
        img.src = draftServicePhotoUrl;
        img.hidden = false;
      } else {
        img.removeAttribute('src');
        img.hidden = true;
      }
    }
    if (cropBtn) cropBtn.hidden = !hasPhoto;
    if (clearBtn) clearBtn.hidden = !hasPhoto;
    if (labelEl) labelEl.textContent = hasPhoto ? 'Change Photo' : '+ Add Photo';
  };

  const resetServiceForm = () => {
    editingServiceId = null;
    draftServicePhotoFile = null;
    draftServiceOrigSource = null;
    setDraftServicePreview('', false);
    const inputEl = $('biz-svc-photo-input');
    if (inputEl) inputEl.value = '';
    if ($('biz-svc-subform-title')) $('biz-svc-subform-title').textContent = 'Add Service or Price Item';
    if ($('biz-svc-name')) $('biz-svc-name').value = '';
    if ($('biz-svc-price')) $('biz-svc-price').value = '';
    if ($('biz-svc-desc')) $('biz-svc-desc').value = '';
    if ($('biz-svc-cat')) $('biz-svc-cat').value = '';
    if ($('biz-svc-badge')) $('biz-svc-badge').value = '';
    if ($('biz-svc-save-btn')) $('biz-svc-save-btn').textContent = '+ Add Item';
    if ($('biz-svc-cancel-edit-btn')) $('biz-svc-cancel-edit-btn').hidden = true;
    if ($('biz-svc-error')) { $('biz-svc-error').hidden = true; $('biz-svc-error').textContent = ''; }
    syncServiceThumbPreview();
  };

  const syncPayBrandPreview = () => {
    const provider = $('biz-pay-provider')?.value || 'gcash';
    const customLabel = ($('biz-pay-custom-label')?.value || '').trim();
    const preview = $('biz-pay-brand-preview');
    const previewText = $('biz-pay-brand-preview-text');
    const customWrap = $('biz-pay-custom-wrap');
    if (customWrap) customWrap.hidden = provider !== 'custom';
    if (preview) preview.dataset.provider = provider;
    if (previewText) {
      previewText.textContent = provider === 'custom'
        ? (customLabel || 'Custom Card')
        : getBrand(provider).label;
    }
  };

  const setDraftPayQrPreview = (url, isObjectUrl = false) => {
    if (draftPayQrObjectUrl && draftPayQrObjectUrl !== url) {
      URL.revokeObjectURL(draftPayQrObjectUrl);
      draftPayQrObjectUrl = '';
    }
    draftPayQrUrl = url || '';
    if (isObjectUrl && url) draftPayQrObjectUrl = url;
  };

  const syncPayQrPreview = () => {
    const img = $('biz-pay-qr-preview');
    const cropBtn = $('biz-pay-crop-btn');
    const clearBtn = $('biz-qr-clear-btn');
    const labelEl = $('biz-qr-upload-label');
    const hasQr = Boolean(draftPayQrUrl);
    if (img) {
      if (hasQr) {
        img.src = draftPayQrUrl;
        img.hidden = false;
      } else {
        img.removeAttribute('src');
        img.hidden = true;
      }
    }
    if (cropBtn) cropBtn.hidden = !hasQr;
    if (clearBtn) clearBtn.hidden = !hasQr;
    if (labelEl) labelEl.textContent = hasQr ? 'Change QR' : 'Upload QR';
  };

  const resetPaymentForm = () => {
    editingPaymentId = null;
    draftPayQrFile = null;
    draftPayOrigSource = null;
    setDraftPayQrPreview('', false);
    const inputEl = $('biz-qr-file-input');
    if (inputEl) inputEl.value = '';
    if ($('biz-pay-subform-title')) $('biz-pay-subform-title').textContent = 'Add Payment Card';
    if ($('biz-pay-provider')) $('biz-pay-provider').value = 'gcash';
    if ($('biz-pay-custom-label')) $('biz-pay-custom-label').value = '';
    if ($('biz-pay-number')) $('biz-pay-number').value = '';
    if ($('biz-pay-name')) $('biz-pay-name').value = '';
    if ($('biz-pay-notes')) $('biz-pay-notes').value = '';
    if ($('biz-pay-save-btn')) $('biz-pay-save-btn').textContent = '+ Add Card';
    if ($('biz-pay-cancel-edit-btn')) $('biz-pay-cancel-edit-btn').hidden = true;
    if ($('biz-pay-error')) { $('biz-pay-error').hidden = true; $('biz-pay-error').textContent = ''; }
    syncPayBrandPreview();
    syncPayQrPreview();
  };

  const persistDraftSlice = async (patch, toastMsg = 'Saved') => {
    if (!window.BusinessStore) return;
    try {
      const res = await window.BusinessStore.save(patch);
      currentMeta = res.data;
      renderAllBusiness(res.data);
      showToast(toastMsg);
    } catch (err) {
      showToast(err?.message || 'Could not save changes.');
    }
  };

  const renderServicesEditorList = () => {
    const listEl = $('biz-svc-editor-list');
    const countEl = $('biz-svc-editor-count');
    if (countEl) countEl.textContent = String(draftServices.length);
    if (!listEl) return;

    listEl.textContent = '';
    if (draftServices.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'biz-editor-empty';
      empty.textContent = 'No menu or service items added yet.';
      listEl.appendChild(empty);
      return;
    }

    draftServices.forEach((svc, idx) => {
      const row = document.createElement('div');
      row.className = 'biz-editor-row';

      if (svc.imageUrl) {
        const th = document.createElement('img');
        th.className = 'biz-editor-thumb';
        th.src = svc.imageUrl;
        th.alt = '';
        row.appendChild(th);
      }

      const info = document.createElement('div');
      info.className = 'biz-editor-row__copy';
      const title = document.createElement('strong');
      title.textContent = svc.name;
      const meta = document.createElement('span');
      meta.textContent = [svc.price, svc.category, svc.badge].filter(Boolean).join(' · ');
      info.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'biz-editor-row__actions';

      const mkBtn = (label, txt, disabled, onClick, isDanger = false) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = isDanger ? 'biz-row-btn is-danger' : 'biz-row-btn';
        b.setAttribute('aria-label', label);
        b.textContent = txt;
        b.disabled = disabled;
        b.addEventListener('click', onClick);
        return b;
      };

      actions.append(
        mkBtn(`Move ${svc.name} up`, '↑', idx === 0, async () => {
          const copy = [...draftServices];
          [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
          draftServices = copy;
          renderServicesEditorList();
          await persistDraftSlice({
            servicesTitle: ($('biz-in-services-title')?.value || '').trim(),
            services: draftServices,
          }, 'Order updated');
        }),
        mkBtn(`Move ${svc.name} down`, '↓', idx === draftServices.length - 1, async () => {
          const copy = [...draftServices];
          [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
          draftServices = copy;
          renderServicesEditorList();
          await persistDraftSlice({
            servicesTitle: ($('biz-in-services-title')?.value || '').trim(),
            services: draftServices,
          }, 'Order updated');
        }),
        mkBtn(`Edit ${svc.name}`, 'Edit', false, () => {
          editingServiceId = svc.id;
          draftServicePhotoFile = null;
          draftServiceOrigSource = svc.imageUrl || null;
          setDraftServicePreview(svc.imageUrl || '', false);
          const inputEl = $('biz-svc-photo-input');
          if (inputEl) inputEl.value = '';
          if ($('biz-svc-subform-title')) $('biz-svc-subform-title').textContent = 'Edit Item';
          if ($('biz-svc-name')) $('biz-svc-name').value = svc.name;
          if ($('biz-svc-price')) $('biz-svc-price').value = svc.price;
          if ($('biz-svc-desc')) $('biz-svc-desc').value = svc.description || '';
          if ($('biz-svc-cat')) $('biz-svc-cat').value = svc.category || '';
          if ($('biz-svc-badge')) $('biz-svc-badge').value = svc.badge || '';
          if ($('biz-svc-save-btn')) $('biz-svc-save-btn').textContent = 'Update Item';
          if ($('biz-svc-cancel-edit-btn')) $('biz-svc-cancel-edit-btn').hidden = false;
          if ($('biz-svc-error')) $('biz-svc-error').hidden = true;
          syncServiceThumbPreview();
          $('biz-svc-name')?.focus();
        }),
        mkBtn(`Delete ${svc.name}`, 'Delete', false, async () => {
          draftServices = draftServices.filter((item) => item.id !== svc.id);
          if (editingServiceId === svc.id) resetServiceForm();
          renderServicesEditorList();
          await persistDraftSlice({
            servicesTitle: ($('biz-in-services-title')?.value || '').trim(),
            services: draftServices,
          }, 'Item removed');
        }, true),
      );

      row.append(info, actions);
      listEl.appendChild(row);
    });
  };

  const renderPaymentsEditorList = () => {
    const listEl = $('biz-pay-editor-list');
    const countEl = $('biz-pay-editor-count');
    if (countEl) countEl.textContent = String(draftPayments.length);
    if (!listEl) return;
    listEl.textContent = '';

    if (draftPayments.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'biz-editor-empty';
      empty.textContent = 'No wallet cards added yet.';
      listEl.appendChild(empty);
      return;
    }

    draftPayments.forEach((acc, idx) => {
      const row = document.createElement('div');
      row.className = 'biz-editor-row';

      const dot = document.createElement('span');
      dot.className = 'wallet-brand-dot wallet-brand-dot--row';
      dot.dataset.provider = acc.provider;
      dot.setAttribute('aria-hidden', 'true');
      row.appendChild(dot);

      const info = document.createElement('div');
      info.className = 'biz-editor-row__copy';
      const title = document.createElement('strong');
      title.textContent = getAccountTitle(acc);
      const meta = document.createElement('span');
      meta.textContent = [acc.accountNumber, acc.accountName, acc.qrUrl ? 'QR attached' : ''].filter(Boolean).join(' · ');
      info.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'biz-editor-row__actions';

      const mkBtn = (label, txt, disabled, onClick, isDanger = false) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = isDanger ? 'biz-row-btn is-danger' : 'biz-row-btn';
        b.setAttribute('aria-label', label);
        b.textContent = txt;
        b.disabled = disabled;
        b.addEventListener('click', onClick);
        return b;
      };

      actions.append(
        mkBtn(`Move ${getAccountTitle(acc)} up`, '↑', idx === 0, async () => {
          const copy = [...draftPayments];
          [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
          draftPayments = copy;
          renderPaymentsEditorList();
          await persistDraftSlice({ paymentAccounts: draftPayments, paymentQrUrl: draftPayments[0]?.qrUrl || '' }, 'Order updated');
        }),
        mkBtn(`Move ${getAccountTitle(acc)} down`, '↓', idx === draftPayments.length - 1, async () => {
          const copy = [...draftPayments];
          [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
          draftPayments = copy;
          renderPaymentsEditorList();
          await persistDraftSlice({ paymentAccounts: draftPayments, paymentQrUrl: draftPayments[0]?.qrUrl || '' }, 'Order updated');
        }),
        mkBtn(`Edit ${getAccountTitle(acc)}`, 'Edit', false, () => {
          editingPaymentId = acc.id;
          draftPayQrFile = null;
          draftPayOrigSource = acc.qrUrl || null;
          setDraftPayQrPreview(acc.qrUrl || '', false);
          const inputEl = $('biz-qr-file-input');
          if (inputEl) inputEl.value = '';
          if ($('biz-pay-subform-title')) $('biz-pay-subform-title').textContent = 'Edit Payment Card';
          if ($('biz-pay-provider')) $('biz-pay-provider').value = PAYMENT_BRANDS[acc.provider] ? acc.provider : 'custom';
          if ($('biz-pay-custom-label')) $('biz-pay-custom-label').value = acc.customLabel || '';
          if ($('biz-pay-number')) $('biz-pay-number').value = acc.accountNumber || '';
          if ($('biz-pay-name')) $('biz-pay-name').value = acc.accountName || '';
          if ($('biz-pay-notes')) $('biz-pay-notes').value = acc.note || '';
          if ($('biz-pay-save-btn')) $('biz-pay-save-btn').textContent = 'Update Card';
          if ($('biz-pay-cancel-edit-btn')) $('biz-pay-cancel-edit-btn').hidden = false;
          if ($('biz-pay-error')) $('biz-pay-error').hidden = true;
          syncPayBrandPreview();
          syncPayQrPreview();
          $('biz-pay-number')?.focus();
        }),
        mkBtn(`Delete ${getAccountTitle(acc)}`, 'Delete', false, async () => {
          draftPayments = draftPayments.filter((item) => item.id !== acc.id);
          if (editingPaymentId === acc.id) resetPaymentForm();
          activeWalletIdx = 0;
          renderPaymentsEditorList();
          await persistDraftSlice({ paymentAccounts: draftPayments, paymentQrUrl: draftPayments[0]?.qrUrl || '' }, 'Card removed');
        }, true),
      );

      row.append(info, actions);
      listEl.appendChild(row);
    });
  };

  const resetContactForm = () => {
    editingContactId = null;
    if ($('biz-tel-label-in')) $('biz-tel-label-in').value = '';
    if ($('biz-tel-num-in')) $('biz-tel-num-in').value = '';
    if ($('biz-tel-save-btn')) $('biz-tel-save-btn').textContent = '+ Add Number';
    if ($('biz-tel-cancel-edit-btn')) $('biz-tel-cancel-edit-btn').hidden = true;
    if ($('biz-tel-error')) { $('biz-tel-error').hidden = true; $('biz-tel-error').textContent = ''; }
  };

  const renderContactsEditorList = () => {
    const listEl = $('biz-tel-editor-list');
    const countEl = $('biz-tel-editor-count');
    if (countEl) countEl.textContent = String(draftContacts.length);
    if (!listEl) return;
    listEl.textContent = '';

    draftContacts.forEach((c) => {
      const row = document.createElement('div');
      row.className = 'biz-editor-row';

      const info = document.createElement('div');
      info.className = 'biz-editor-row__copy';
      const title = document.createElement('strong');
      title.textContent = c.number;
      const meta = document.createElement('span');
      meta.textContent = c.label || 'Phone';
      info.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'biz-editor-row__actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'biz-row-btn';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => {
        editingContactId = c.id;
        if ($('biz-tel-label-in')) $('biz-tel-label-in').value = c.label || '';
        if ($('biz-tel-num-in')) $('biz-tel-num-in').value = c.number || '';
        if ($('biz-tel-save-btn')) $('biz-tel-save-btn').textContent = 'Update Number';
        if ($('biz-tel-cancel-edit-btn')) $('biz-tel-cancel-edit-btn').hidden = false;
        if ($('biz-tel-error')) $('biz-tel-error').hidden = true;
        $('biz-tel-num-in')?.focus();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'biz-row-btn is-danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        draftContacts = draftContacts.filter((item) => item.id !== c.id);
        if (editingContactId === c.id) resetContactForm();
        renderContactsEditorList();
      });

      actions.append(editBtn, delBtn);
      row.append(info, actions);
      listEl.appendChild(row);
    });
  };

  const openBusinessModal = (tabKey = 'info', triggerEl = null) => {
    if (isViewMode() || !currentMeta) return;
    const modal = $('business-modal');
    const backdrop = $('business-backdrop');
    if (!modal || !backdrop) return;

    lastTriggerEl = triggerEl || document.activeElement;

    // Populate Tab 1: Business Info & Contact Numbers
    if ($('biz-in-name')) $('biz-in-name').value = currentMeta.businessName || '';
    if ($('biz-in-tagline')) $('biz-in-tagline').value = currentMeta.tagline || '';
    if ($('biz-in-category')) $('biz-in-category').value = currentMeta.category || '';
    if ($('biz-in-open-status')) $('biz-in-open-status').value = currentMeta.openStatus || '';
    if ($('biz-in-hours')) $('biz-in-hours').value = currentMeta.storeHours || currentMeta.hours || '';
    if ($('biz-in-location')) $('biz-in-location').value = currentMeta.address || currentMeta.location || '';
    if ($('biz-in-maps')) $('biz-in-maps').value = currentMeta.mapsUrl || '';
    draftContacts = Array.isArray(currentMeta.contactNumbers) ? currentMeta.contactNumbers.map((c) => ({ ...c })) : [];
    resetContactForm();
    renderContactsEditorList();
    if ($('biz-in-email')) $('biz-in-email').value = currentMeta.email || '';
    if ($('biz-in-booking')) $('biz-in-booking').value = currentMeta.bookingUrl || '';
    if ($('biz-in-website')) $('biz-in-website').value = currentMeta.websiteUrl || currentMeta.website || '';
    if ($('biz-info-error')) { $('biz-info-error').hidden = true; $('biz-info-error').textContent = ''; }

    // Populate Tab 2: Services
    if ($('biz-in-services-title')) $('biz-in-services-title').value = currentMeta.servicesTitle || 'Signature Menu & Services';
    draftServices = (currentMeta.services || []).map((s) => ({ ...s }));
    resetServiceForm();
    renderServicesEditorList();

    // Populate Tab 3: Payment Wallet
    draftPayments = (currentMeta.paymentAccounts || []).map((p) => ({ ...p }));
    resetPaymentForm();
    renderPaymentsEditorList();

    setModalTab(tabKey);
    backdrop.hidden = false;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    document.dispatchEvent(new CustomEvent('profile:close-dock'));
    window.requestAnimationFrame(() => {
      modal.classList.add('is-open');
      backdrop.classList.add('is-open');
    });
  };

  const closeBusinessModal = () => {
    const modal = $('business-modal');
    const backdrop = $('business-backdrop');
    if (!modal || !backdrop || modal.hidden) return;
    modal.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    document.dispatchEvent(new CustomEvent('profile:open-dock'));
    window.setTimeout(() => {
      if (modal.classList.contains('is-open')) return;
      modal.hidden = true;
      backdrop.hidden = true;
      resetServiceForm();
      resetPaymentForm();
      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
        lastTriggerEl.focus();
      }
    }, 180);
  };

  const saveWholeBusinessModal = async () => {
    const infoErr = $('biz-info-error');
    const rawBooking = ($('biz-in-booking')?.value || '').trim();
    const rawMaps = ($('biz-in-maps')?.value || '').trim();
    const rawWebsite = ($('biz-in-website')?.value || '').trim();

    if (rawBooking && !sanitizeUrl(rawBooking, true)) {
      setModalTab('info');
      if (infoErr) {
        infoErr.textContent = 'Enter a valid https://, http://, mailto:, or tel: link for Booking URL.';
        infoErr.hidden = false;
      }
      $('biz-in-booking')?.focus();
      return;
    }

    if (rawMaps && !sanitizeUrl(rawMaps, false)) {
      setModalTab('info');
      if (infoErr) {
        infoErr.textContent = 'Enter a valid https:// or http:// Google Maps URL.';
        infoErr.hidden = false;
      }
      $('biz-in-maps')?.focus();
      return;
    }

    if (rawWebsite && !sanitizeUrl(rawWebsite, false)) {
      setModalTab('info');
      if (infoErr) {
        infoErr.textContent = 'Enter a valid https:// or http:// website URL.';
        infoErr.hidden = false;
      }
      $('biz-in-website')?.focus();
      return;
    }

    const addr = ($('biz-in-location')?.value || '').trim();
    const hrs = ($('biz-in-hours')?.value || '').trim();
    const patch = {
      businessName: ($('biz-in-name')?.value || '').trim(),
      tagline: ($('biz-in-tagline')?.value || '').trim(),
      category: ($('biz-in-category')?.value || '').trim(),
      openStatus: ($('biz-in-open-status')?.value || '').trim(),
      hours: hrs,
      storeHours: hrs,
      location: addr,
      address: addr,
      mapsUrl: rawMaps,
      contactNumbers: draftContacts,
      phone: draftContacts[0]?.number || '',
      email: ($('biz-in-email')?.value || '').trim(),
      bookingUrl: rawBooking,
      website: rawWebsite,
      websiteUrl: rawWebsite,
      servicesTitle: ($('biz-in-services-title')?.value || '').trim() || 'Signature Menu & Services',
      services: draftServices,
      paymentAccounts: draftPayments,
      paymentQrUrl: draftPayments[0]?.qrUrl || '',
      qrImageUrl: draftPayments[0]?.qrUrl || '',
    };

    try {
      const res = await window.BusinessStore.save(patch);
      currentMeta = res.data;
      renderAllBusiness(res.data);
      showToast(res.remoteSynced ? 'Business card saved!' : 'Business card saved locally!');
      closeBusinessModal();
    } catch (err) {
      showToast(err?.message || 'Could not save business details.');
    }
  };

  /* ------------------------------------------------------------------------
     Event Wiring & Boot
     ------------------------------------------------------------------------ */
  const bindEvents = () => {
    $('open-biz-info-btn')?.addEventListener('click', (e) => openBusinessModal('info', e.currentTarget));
    $('open-biz-contact-btn')?.addEventListener('click', (e) => openBusinessModal('info', e.currentTarget));
    $('empty-add-contact-btn')?.addEventListener('click', (e) => openBusinessModal('info', e.currentTarget));
    $('open-biz-services-btn')?.addEventListener('click', (e) => openBusinessModal('services', e.currentTarget));
    $('empty-add-service-btn')?.addEventListener('click', (e) => openBusinessModal('services', e.currentTarget));
    $('open-biz-payments-btn')?.addEventListener('click', (e) => openBusinessModal('payments', e.currentTarget));
    $('empty-add-payment-btn')?.addEventListener('click', (e) => openBusinessModal('payments', e.currentTarget));

    $('biz-tel-save-btn')?.addEventListener('click', () => {
      const label = ($('biz-tel-label-in')?.value || '').trim().slice(0, 32) || 'Mobile · Main Line';
      const number = ($('biz-tel-num-in')?.value || '').trim().slice(0, 28);
      const errEl = $('biz-tel-error');
      if (!number) {
        if (errEl) {
          errEl.textContent = 'Please enter a phone number.';
          errEl.hidden = false;
        }
        $('biz-tel-num-in')?.focus();
        return;
      }
      if (!editingContactId && draftContacts.length >= MAX_CONTACTS) {
        if (errEl) {
          errEl.textContent = `Maximum of ${MAX_CONTACTS} contact numbers reached.`;
          errEl.hidden = false;
        }
        return;
      }
      if (editingContactId) {
        draftContacts = draftContacts.map((c) => (c.id === editingContactId ? { ...c, label, number } : c));
      } else {
        draftContacts = [...draftContacts, { id: window.BusinessStore.makeId('tel'), label, number }];
      }
      resetContactForm();
      renderContactsEditorList();
    });
    $('biz-tel-cancel-edit-btn')?.addEventListener('click', resetContactForm);
    $('biz-save-contact-btn')?.addEventListener('click', () => {
      if (currentMeta) downloadBusinessVCard(currentMeta);
    });

    $('close-business-modal-btn')?.addEventListener('click', closeBusinessModal);
    $('biz-modal-cancel-btn')?.addEventListener('click', closeBusinessModal);
    $('business-backdrop')?.addEventListener('click', closeBusinessModal);
    $('biz-modal-save-btn')?.addEventListener('click', saveWholeBusinessModal);

    // QR lightbox controls
    $('close-biz-qr-modal-btn')?.addEventListener('click', closeQrModal);
    $('biz-qr-modal-close-btn')?.addEventListener('click', closeQrModal);
    $('biz-qr-backdrop')?.addEventListener('click', closeQrModal);
    $('biz-qr-modal-copy-btn')?.addEventListener('click', async () => {
      if (!activeQrAccount?.accountNumber) return;
      const ok = await copySafe(activeQrAccount.accountNumber);
      showToast(ok ? `${getAccountTitle(activeQrAccount)} number copied!` : 'Please copy manually.');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (document.body.classList.contains('crop-modal-open')) return;
      if ($('biz-qr-modal') && !$('biz-qr-modal').hidden) {
        closeQrModal();
        return;
      }
      if ($('business-modal') && !$('business-modal').hidden) {
        closeBusinessModal();
      }
    });

    document.querySelectorAll('[data-biz-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setModalTab(btn.dataset.bizTab));
    });

    $('biz-services-toggle')?.addEventListener('click', () => {
      isServicesExpanded = !isServicesExpanded;
      if (currentMeta) renderServicesCard(currentMeta);
    });

    // Service thumbnail upload -> auto-open ImageCropper (non-destructive original File kept)
    $('biz-svc-photo-input')?.addEventListener('change', async (e) => {
      const file = e.target?.files?.[0];
      e.target.value = '';
      if (!file) return;
      if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
        showToast('Please choose a PNG, JPG, or WebP image.');
        return;
      }
      if (window.ImageCropper?.open) {
        const cropped = await window.ImageCropper.open(file, SVC_CROP_OPTIONS);
        if (!cropped) return;
        draftServiceOrigSource = file;
        draftServicePhotoFile = cropped;
        setDraftServicePreview(URL.createObjectURL(cropped), true);
        syncServiceThumbPreview();
        showToast('Photo cropped — click Add/Update Item to save.');
        return;
      }
      try {
        draftServiceOrigSource = file;
        draftServicePhotoFile = null;
        setDraftServicePreview(await uploadOrInlineMedia(file, 'business-services', {
          maxDim: 500,
          quality: 0.85,
          preservePng: false,
        }), false);
        syncServiceThumbPreview();
        showToast('Photo ready — click Add/Update Item to save.');
      } catch {
        showToast('Could not process photo.');
      }
    });

    $('biz-svc-crop-btn')?.addEventListener('click', async () => {
      const source = draftServiceOrigSource || draftServicePhotoUrl;
      if (!source || !window.ImageCropper?.open) return;
      const cropped = await window.ImageCropper.open(source, SVC_CROP_OPTIONS);
      if (!cropped) return;
      draftServicePhotoFile = cropped;
      setDraftServicePreview(URL.createObjectURL(cropped), true);
      syncServiceThumbPreview();
      showToast('Photo updated — click Add/Update Item to save.');
    });

    $('biz-svc-photo-clear-btn')?.addEventListener('click', () => {
      draftServicePhotoFile = null;
      draftServiceOrigSource = null;
      setDraftServicePreview('', false);
      const inputEl = $('biz-svc-photo-input');
      if (inputEl) inputEl.value = '';
      syncServiceThumbPreview();
    });

    // Add / Update service item
    $('biz-svc-save-btn')?.addEventListener('click', async () => {
      const name = ($('biz-svc-name')?.value || '').trim().slice(0, 60);
      const price = ($('biz-svc-price')?.value || '').trim().slice(0, 28);
      const description = ($('biz-svc-desc')?.value || '').trim().slice(0, 140);
      const category = ($('biz-svc-cat')?.value || '').trim().slice(0, 24);
      const badge = ($('biz-svc-badge')?.value || '').trim().slice(0, 18);
      const errEl = $('biz-svc-error');
      const saveBtn = $('biz-svc-save-btn');

      if (!name || !price) {
        if (errEl) {
          errEl.textContent = 'Please enter both a Service / Item Name and a Price.';
          errEl.hidden = false;
        }
        (!name ? $('biz-svc-name') : $('biz-svc-price'))?.focus();
        return;
      }

      if (!editingServiceId && draftServices.length >= MAX_SERVICES) {
        if (errEl) {
          errEl.textContent = `Maximum of ${MAX_SERVICES} items reached.`;
          errEl.hidden = false;
        }
        return;
      }

      let imageUrl = draftServicePhotoUrl || '';
      if (draftServicePhotoFile) {
        if (saveBtn) saveBtn.disabled = true;
        try {
          imageUrl = await uploadOrInlineMedia(draftServicePhotoFile, 'business-services', {
            maxDim: 500,
            quality: 0.85,
            preservePng: false,
          });
        } catch {
          showToast('Could not process photo.');
          if (saveBtn) saveBtn.disabled = false;
          return;
        } finally {
          if (saveBtn) saveBtn.disabled = false;
        }
      }
      if (editingServiceId) {
        draftServices = draftServices.map((s) => (
          s.id === editingServiceId ? { ...s, name, price, description, category, badge, imageUrl } : s
        ));
      } else {
        draftServices = [
          ...draftServices,
          { id: window.BusinessStore.makeId('svc'), name, price, description, category, badge, imageUrl },
        ];
      }

      resetServiceForm();
      renderServicesEditorList();
      await persistDraftSlice({
        servicesTitle: ($('biz-in-services-title')?.value || '').trim() || 'Signature Menu & Services',
        services: draftServices,
      }, 'Saved');
    });

    $('biz-svc-cancel-edit-btn')?.addEventListener('click', resetServiceForm);

    // Wallet provider live preview
    $('biz-pay-provider')?.addEventListener('change', syncPayBrandPreview);
    $('biz-pay-custom-label')?.addEventListener('input', syncPayBrandPreview);

    // Per-account QR upload -> auto-open ImageCropper (non-destructive original File kept)
    $('biz-qr-file-input')?.addEventListener('change', async (e) => {
      const file = e.target?.files?.[0];
      e.target.value = '';
      if (!file) return;
      if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
        showToast('Please choose a PNG, JPG, or WebP QR image.');
        return;
      }
      if (window.ImageCropper?.open) {
        const cropped = await window.ImageCropper.open(file, QR_CROP_OPTIONS);
        if (!cropped) return;
        draftPayOrigSource = file;
        draftPayQrFile = cropped;
        setDraftPayQrPreview(URL.createObjectURL(cropped), true);
        syncPayQrPreview();
        showToast('QR cropped — click Add/Update Card to save.');
        return;
      }
      try {
        draftPayOrigSource = file;
        draftPayQrFile = null;
        setDraftPayQrPreview(await uploadOrInlineMedia(file, 'business-qr', {
          maxDim: 900,
          quality: 0.92,
          preservePng: false,
        }), false);
        syncPayQrPreview();
        showToast('QR ready — click Add/Update Card to save.');
      } catch {
        showToast('Could not process QR image.');
      }
    });

    $('biz-pay-crop-btn')?.addEventListener('click', async () => {
      const source = draftPayOrigSource || draftPayQrUrl;
      if (!source || !window.ImageCropper?.open) return;
      const cropped = await window.ImageCropper.open(source, QR_CROP_OPTIONS);
      if (!cropped) return;
      draftPayQrFile = cropped;
      setDraftPayQrPreview(URL.createObjectURL(cropped), true);
      syncPayQrPreview();
      showToast('QR updated — click Add/Update Card to save.');
    });

    $('biz-qr-clear-btn')?.addEventListener('click', () => {
      draftPayQrFile = null;
      draftPayOrigSource = null;
      setDraftPayQrPreview('', false);
      const inputEl = $('biz-qr-file-input');
      if (inputEl) inputEl.value = '';
      syncPayQrPreview();
    });

    // Add / Update wallet card (minimal flexible validation: Provider + Number OR QR)
    $('biz-pay-save-btn')?.addEventListener('click', async () => {
      const providerRaw = $('biz-pay-provider')?.value || 'gcash';
      const provider = PAYMENT_BRANDS[providerRaw] ? providerRaw : 'custom';
      const customLabel = ($('biz-pay-custom-label')?.value || '').trim().slice(0, 28);
      const accountNumber = ($('biz-pay-number')?.value || '').trim().slice(0, 48);
      const accountName = ($('biz-pay-name')?.value || '').trim().slice(0, 60);
      const note = ($('biz-pay-notes')?.value || '').trim().slice(0, 120);
      const errEl = $('biz-pay-error');
      const saveBtn = $('biz-pay-save-btn');

      if (provider === 'custom' && !customLabel) {
        if (errEl) {
          errEl.textContent = 'Please enter a Custom Label for this payment provider.';
          errEl.hidden = false;
        }
        $('biz-pay-custom-label')?.focus();
        return;
      }

      if (!accountNumber && !draftPayQrUrl) {
        if (errEl) {
          errEl.textContent = 'Add an Account Number or upload a QR Pass.';
          errEl.hidden = false;
        }
        $('biz-pay-number')?.focus();
        return;
      }

      if (!editingPaymentId && draftPayments.length >= MAX_PAYMENTS) {
        if (errEl) {
          errEl.textContent = `Maximum of ${MAX_PAYMENTS} payment cards reached.`;
          errEl.hidden = false;
        }
        return;
      }

      let qrUrl = draftPayQrUrl || '';
      if (draftPayQrFile) {
        if (saveBtn) saveBtn.disabled = true;
        try {
          qrUrl = await uploadOrInlineMedia(draftPayQrFile, 'business-qr', {
            maxDim: 900,
            quality: 0.92,
            preservePng: false,
          });
        } catch {
          showToast('Could not process QR image.');
          if (saveBtn) saveBtn.disabled = false;
          return;
        } finally {
          if (saveBtn) saveBtn.disabled = false;
        }
      }
      if (editingPaymentId) {
        draftPayments = draftPayments.map((p) => (
          p.id === editingPaymentId ? { ...p, provider, customLabel, accountName, accountNumber, note, qrUrl } : p
        ));
      } else {
        draftPayments = [
          ...draftPayments,
          { id: window.BusinessStore.makeId('pay'), provider, customLabel, accountName, accountNumber, note, qrUrl },
        ];
        activeWalletIdx = draftPayments.length - 1;
      }

      resetPaymentForm();
      renderPaymentsEditorList();
      await persistDraftSlice({
        paymentAccounts: draftPayments,
        paymentQrUrl: draftPayments[0]?.qrUrl || '',
        qrImageUrl: draftPayments[0]?.qrUrl || '',
      }, 'Wallet updated!');
    });

    $('biz-pay-cancel-edit-btn')?.addEventListener('click', resetPaymentForm);

    window.addEventListener('mn:business-updated', (e) => {
      if (e?.detail && profileType === 'business') renderAllBusiness(e.detail);
    });

    // Re-evaluate desktop empty-column collapse when socials/moments update
    window.addEventListener('mn:business-section-visibility', emitBusinessRendered);
    window.addEventListener('resize', syncWalletStageHeight);
  };

  const applyProfileType = (type) => {
    profileType = type === 'business' ? 'business' : 'personal';
    document.body.dataset.profileType = profileType;
    try {
      window.dispatchEvent(new CustomEvent('mn:profile-type-changed', { detail: { profileType } }));
    } catch {
      // Ignore
    }
  };

  const init = async () => {
    if (!window.BusinessStore) return;
    bindEvents();

    const ctx = window.AppCard?.ready ? await window.AppCard.ready() : { mode: 'local' };
    const type = window.BusinessStore.getProfileType(ctx);
    applyProfileType(type);

    if (type !== 'business') return;
    const meta = await window.BusinessStore.get();
    renderAllBusiness(meta);

    // Ensure Business Name stays authoritative after sibling deferred scripts finish
    window.requestAnimationFrame(() => {
      if (profileType === 'business' && currentMeta) renderBusinessHero(currentMeta);
    });
    window.addEventListener('load', () => {
      if (profileType === 'business' && currentMeta) renderBusinessHero(currentMeta);
    }, { once: true });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
