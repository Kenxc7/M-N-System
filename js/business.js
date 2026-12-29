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

  let activeTab = 'info';
  let editingServiceId = null;
  let editingPaymentId = null;
  let draftServices = [];
  let draftServicePhotoUrl = '';
  let draftPayments = [];
  let draftPayQrUrl = '';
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
    sanitizePhoneForTel(meta?.phone)
  );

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
    const tel = sanitizePhoneForTel(meta.phone);
    if (tel) lines.push(`TEL;TYPE=WORK,VOICE:${tel}`);
    if (meta.email) lines.push(`EMAIL;TYPE=WORK:${escapeVCard(meta.email)}`);
    const url = sanitizeUrl(meta.website, false) || window.location.href;
    if (url) lines.push(`URL:${url}`);
    if (meta.location) lines.push(`ADR;TYPE=WORK:;;${escapeVCard(meta.location)};;;;`);
    const noteParts = [meta.tagline, meta.hours].filter(Boolean);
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

    // Single-row Luminous Action Dock
    const primaryCta = $('biz-primary-cta');
    const callCta = $('biz-call-cta');
    const mapsCta = $('biz-maps-cta');
    const webCta = $('biz-web-cta');
    const emailCta = $('biz-email-cta');

    const bookingUrl = sanitizeUrl(meta.bookingUrl, true);
    const tel = sanitizePhoneForTel(meta.phone);
    const mapsUrl = sanitizeUrl(meta.mapsUrl, false);
    const webUrl = sanitizeUrl(meta.website, false);
    const email = (meta.email || '').trim();

    if (primaryCta) {
      primaryCta.hidden = !bookingUrl;
      if (bookingUrl) {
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

    if (callCta) {
      callCta.hidden = !tel;
      if (tel) callCta.href = `tel:${tel}`;
    }
    if (mapsCta) {
      mapsCta.hidden = !mapsUrl;
      if (mapsUrl) mapsCta.href = mapsUrl;
    }
    if (webCta) {
      webCta.hidden = !webUrl;
      if (webUrl) webCta.href = webUrl;
    }
    if (emailCta) {
      emailCta.hidden = !email;
      if (email) emailCta.href = `mailto:${encodeURIComponent(email)}`;
    }

    const iconsWrap = $('biz-dock-icons');
    if (iconsWrap) {
      iconsWrap.hidden = !Boolean(tel || mapsUrl || webUrl || email);
    }

    const dockTitle = $('biz-save-contact-btn');
    if (dockTitle) {
      dockTitle.setAttribute('aria-label', `Save ${displayName} contact (.vcf)`);
    }
  };

  /* ------------------------------------------------------------------------
     2. Asymmetric 2-Column Location & Store Hours (#business-quick-info)
     ------------------------------------------------------------------------ */
  const renderQuickInfo = (meta) => {
    const sec = $('business-quick-info');
    const locTile = $('biz-location-tile');
    const locVal = $('biz-location-value');
    const mapsLink = $('biz-open-maps-link');
    const hrsTile = $('biz-hours-tile');
    const hrsVal = $('biz-hours-value');
    const hrsSub = $('biz-hours-sub');
    if (!sec) return;

    const hasLoc = Boolean(meta.location);
    const hasHrs = Boolean(meta.hours);

    if (locTile && locVal) {
      locTile.hidden = !hasLoc;
      locVal.textContent = meta.location || '';
      const safeMaps = sanitizeUrl(meta.mapsUrl, false);
      if (mapsLink) {
        mapsLink.hidden = !safeMaps;
        if (safeMaps) mapsLink.href = safeMaps;
      }
    }

    if (hrsTile && hrsVal) {
      hrsTile.hidden = !hasHrs;
      const parts = String(meta.hours || '').split(/\s*[·|]\s*/);
      if (parts.length >= 2) {
        hrsVal.textContent = parts[0];
        if (hrsSub) {
          hrsSub.textContent = parts.slice(1).join(' · ');
          hrsSub.hidden = false;
        }
      } else {
        hrsVal.textContent = meta.hours || '';
        if (hrsSub) hrsSub.hidden = true;
      }
    }

    const visibleCount = (hasLoc ? 1 : 0) + (hasHrs ? 1 : 0);
    sec.hidden = visibleCount === 0;
    sec.classList.toggle('is-single-tile', visibleCount === 1);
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

      // Clean editorial copy (NO "Description:" or "Category:" prefixes!)
      if (service.description) {
        const descEl = document.createElement('p');
        descEl.className = 'biz-service-desc';
        descEl.textContent = service.description;
        body.appendChild(descEl);
      }

      if (service.category || canInquire) {
        const bottomRow = document.createElement('div');
        bottomRow.className = 'biz-service-bottom';

        const catSlot = document.createElement('span');
        catSlot.className = 'biz-service-cat-pill';
        if (service.category) {
          catSlot.textContent = service.category;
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
    if ($('biz-qr-modal-name')) $('biz-qr-modal-name').textContent = acc.accountName || title;
    if ($('biz-qr-modal-number')) $('biz-qr-modal-number').textContent = acc.accountNumber || '';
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

  const renderWalletCard = (meta) => {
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
      sec.hidden = viewOnly;
      if (wrap) wrap.hidden = true;
      if (emptyEl) emptyEl.hidden = viewOnly;
      return;
    }

    sec.hidden = false;
    if (emptyEl) emptyEl.hidden = true;
    if (wrap) wrap.hidden = false;

    if (activeWalletIdx >= accounts.length) activeWalletIdx = 0;

    // Provider switcher pills row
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
      btn.addEventListener('click', () => {
        activeWalletIdx = idx;
        renderWalletCard(currentMeta);
      });
      tabsEl.appendChild(btn);
    });

    // Stacked peeking card deck (up to 2 peeking inactive cards behind active front card)
    deckEl.textContent = '';
    const orderedOthers = accounts
      .map((acc, idx) => ({ acc, idx }))
      .filter((entry) => entry.idx !== activeWalletIdx);
    const peeking = orderedOthers.slice(0, 2);

    deckEl.dataset.peekCount = String(peeking.length);

    peeking.forEach((entry, pIdx) => {
      const depth = peeking.length - pIdx; // 2 = farthest back, 1 = middle
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = `wallet-card-peek wallet-card-peek--depth-${depth}`;
      backBtn.dataset.provider = entry.acc.provider;
      backBtn.setAttribute('aria-label', `Switch wallet to ${getAccountTitle(entry.acc)}`);

      const lbl = document.createElement('span');
      lbl.className = 'wallet-peek-label';
      lbl.textContent = getAccountTitle(entry.acc);
      backBtn.appendChild(lbl);

      backBtn.addEventListener('click', () => {
        activeWalletIdx = entry.idx;
        renderWalletCard(currentMeta);
      });
      deckEl.appendChild(backBtn);
    });

    const activeAcc = accounts[activeWalletIdx];
    const brand = getBrand(activeAcc.provider);
    const title = getAccountTitle(activeAcc);

    const front = document.createElement('article');
    front.className = 'wallet-card';
    front.dataset.provider = activeAcc.provider;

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
    front.appendChild(topRow);

    // Middle row: account number + name/note + tactile Copy pill
    const midRow = document.createElement('div');
    midRow.className = 'wallet-card__mid';

    const numCol = document.createElement('div');
    numCol.className = 'wallet-card__info';

    const numEl = document.createElement('div');
    numEl.className = 'wallet-card__number';
    numEl.textContent = activeAcc.accountNumber || activeAcc.accountName || title;
    numCol.appendChild(numEl);

    const subParts = [activeAcc.accountName, activeAcc.note].filter(Boolean);
    if (subParts.length > 0 && activeAcc.accountNumber) {
      const subEl = document.createElement('div');
      subEl.className = 'wallet-card__holder';
      subEl.textContent = subParts.join(' · ');
      numCol.appendChild(subEl);
    }

    midRow.appendChild(numCol);

    if (activeAcc.accountNumber) {
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'wallet-copy-btn';
      copyBtn.textContent = 'Copy';
      copyBtn.setAttribute('aria-label', `Copy ${title} account number`);
      copyBtn.addEventListener('click', async () => {
        const rawDigits = activeAcc.accountNumber;
        const ok = await copySafe(rawDigits);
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

    front.appendChild(midRow);

    // Bottom strip: Show Full QR Pass pill + viewfinder QR thumbnail
    const hasQr = Boolean(activeAcc.qrUrl);
    if (hasQr || !viewOnly) {
      const botRow = document.createElement('div');
      botRow.className = 'wallet-card__bottom';

      if (hasQr) {
        const qrPassBtn = document.createElement('button');
        qrPassBtn.type = 'button';
        qrPassBtn.className = 'wallet-qr-pass-btn';
        qrPassBtn.textContent = 'Show Full QR Pass ↻';
        qrPassBtn.addEventListener('click', () => openQrModal(activeAcc, qrPassBtn));
        botRow.appendChild(qrPassBtn);

        const qrThumbBtn = document.createElement('button');
        qrThumbBtn.type = 'button';
        qrThumbBtn.className = 'wallet-qr-thumb';
        qrThumbBtn.setAttribute('aria-label', `Open full ${title} QR scanner pass`);
        const thumbImg = document.createElement('img');
        thumbImg.src = activeAcc.qrUrl;
        thumbImg.alt = '';
        thumbImg.loading = 'lazy';
        thumbImg.decoding = 'async';
        thumbImg.addEventListener('error', () => {
          thumbImg.remove();
          qrThumbBtn.appendChild(createQrGlyphSvg());
        });
        qrThumbBtn.appendChild(thumbImg);
        qrThumbBtn.addEventListener('click', () => openQrModal(activeAcc, qrThumbBtn));
        botRow.appendChild(qrThumbBtn);
      } else if (!viewOnly) {
        const addQrBtn = document.createElement('button');
        addQrBtn.type = 'button';
        addQrBtn.className = 'wallet-add-qr-btn';
        addQrBtn.textContent = '+ Add QR';
        addQrBtn.addEventListener('click', () => openBusinessModal('payments', addQrBtn));
        botRow.appendChild(addQrBtn);
      }

      front.appendChild(botRow);
    }

    deckEl.appendChild(front);
  };

  /* ------------------------------------------------------------------------
     Desktop Empty-Column Collapse & Subtle Staggered Reveal
     ------------------------------------------------------------------------ */
  const syncDesktopGridCollapse = () => {
    const grid = $('biz-bento-grid');
    if (!grid) return;
    const momHidden = $('moments')?.hidden ?? true;
    const payHidden = $('business-payments')?.hidden ?? true;
    grid.classList.toggle('is-single-col', momHidden && payHidden);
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
    renderQuickInfo(meta);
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

  const syncServiceThumbPreview = () => {
    const img = $('biz-svc-photo-preview');
    const clearBtn = $('biz-svc-photo-clear-btn');
    if (img) {
      if (draftServicePhotoUrl) {
        img.src = draftServicePhotoUrl;
        img.hidden = false;
      } else {
        img.removeAttribute('src');
        img.hidden = true;
      }
    }
    if (clearBtn) clearBtn.hidden = !draftServicePhotoUrl;
  };

  const resetServiceForm = () => {
    editingServiceId = null;
    draftServicePhotoUrl = '';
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

  const syncPayQrPreview = () => {
    const img = $('biz-pay-qr-preview');
    const clearBtn = $('biz-qr-clear-btn');
    if (img) {
      if (draftPayQrUrl) {
        img.src = draftPayQrUrl;
        img.hidden = false;
      } else {
        img.removeAttribute('src');
        img.hidden = true;
      }
    }
    if (clearBtn) clearBtn.hidden = !draftPayQrUrl;
  };

  const resetPaymentForm = () => {
    editingPaymentId = null;
    draftPayQrUrl = '';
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
          draftServicePhotoUrl = svc.imageUrl || '';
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
          draftPayQrUrl = acc.qrUrl || '';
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

  const openBusinessModal = (tabKey = 'info', triggerEl = null) => {
    if (isViewMode() || !currentMeta) return;
    const modal = $('business-modal');
    const backdrop = $('business-backdrop');
    if (!modal || !backdrop) return;

    lastTriggerEl = triggerEl || document.activeElement;

    // Populate Tab 1: Business Info
    if ($('biz-in-name')) $('biz-in-name').value = currentMeta.businessName || '';
    if ($('biz-in-tagline')) $('biz-in-tagline').value = currentMeta.tagline || '';
    if ($('biz-in-category')) $('biz-in-category').value = currentMeta.category || '';
    if ($('biz-in-open-status')) $('biz-in-open-status').value = currentMeta.openStatus || '';
    if ($('biz-in-hours')) $('biz-in-hours').value = currentMeta.hours || '';
    if ($('biz-in-location')) $('biz-in-location').value = currentMeta.location || '';
    if ($('biz-in-maps')) $('biz-in-maps').value = currentMeta.mapsUrl || '';
    if ($('biz-in-phone')) $('biz-in-phone').value = currentMeta.phone || '';
    if ($('biz-in-email')) $('biz-in-email').value = currentMeta.email || '';
    if ($('biz-in-booking')) $('biz-in-booking').value = currentMeta.bookingUrl || '';
    if ($('biz-in-website')) $('biz-in-website').value = currentMeta.website || '';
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
      modal.hidden = true;
      backdrop.hidden = true;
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

    const patch = {
      businessName: ($('biz-in-name')?.value || '').trim(),
      tagline: ($('biz-in-tagline')?.value || '').trim(),
      category: ($('biz-in-category')?.value || '').trim(),
      openStatus: ($('biz-in-open-status')?.value || '').trim(),
      hours: ($('biz-in-hours')?.value || '').trim(),
      location: ($('biz-in-location')?.value || '').trim(),
      mapsUrl: rawMaps,
      phone: ($('biz-in-phone')?.value || '').trim(),
      email: ($('biz-in-email')?.value || '').trim(),
      bookingUrl: rawBooking,
      website: rawWebsite,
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
    $('open-biz-services-btn')?.addEventListener('click', (e) => openBusinessModal('services', e.currentTarget));
    $('empty-add-service-btn')?.addEventListener('click', (e) => openBusinessModal('services', e.currentTarget));
    $('open-biz-payments-btn')?.addEventListener('click', (e) => openBusinessModal('payments', e.currentTarget));
    $('empty-add-payment-btn')?.addEventListener('click', (e) => openBusinessModal('payments', e.currentTarget));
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

    // Service thumbnail upload (<= 400px JPEG)
    $('biz-svc-photo-input')?.addEventListener('change', async (e) => {
      const file = e.target?.files?.[0];
      e.target.value = '';
      if (!file) return;
      if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
        showToast('Please choose a PNG, JPG, or WebP image.');
        return;
      }
      try {
        draftServicePhotoUrl = await uploadOrInlineMedia(file, 'business-services', {
          maxDim: 400,
          quality: 0.84,
          preservePng: false,
        });
        syncServiceThumbPreview();
        showToast('Photo ready — click Add/Update Item to save.');
      } catch {
        showToast('Could not process photo.');
      }
    });

    $('biz-svc-photo-clear-btn')?.addEventListener('click', () => {
      draftServicePhotoUrl = '';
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

      const imageUrl = draftServicePhotoUrl || '';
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

    // Per-account QR upload (<= 800px crisp PNG preserving scanner accuracy)
    $('biz-qr-file-input')?.addEventListener('change', async (e) => {
      const file = e.target?.files?.[0];
      e.target.value = '';
      if (!file) return;
      if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
        showToast('Please choose a PNG, JPG, or WebP QR image.');
        return;
      }
      try {
        draftPayQrUrl = await uploadOrInlineMedia(file, 'business-qr', {
          maxDim: 800,
          preservePng: true,
        });
        syncPayQrPreview();
        showToast('QR ready — click Add/Update Card to save.');
      } catch {
        showToast('Could not process QR image.');
      }
    });

    $('biz-qr-clear-btn')?.addEventListener('click', () => {
      draftPayQrUrl = '';
      syncPayQrPreview();
    });

    // Add / Update wallet card
    $('biz-pay-save-btn')?.addEventListener('click', async () => {
      const providerRaw = $('biz-pay-provider')?.value || 'gcash';
      const provider = PAYMENT_BRANDS[providerRaw] ? providerRaw : 'custom';
      const customLabel = ($('biz-pay-custom-label')?.value || '').trim().slice(0, 28);
      const accountNumber = ($('biz-pay-number')?.value || '').trim().slice(0, 48);
      const accountName = ($('biz-pay-name')?.value || '').trim().slice(0, 60);
      const note = ($('biz-pay-notes')?.value || '').trim().slice(0, 120);
      const errEl = $('biz-pay-error');

      if (provider === 'custom' && !customLabel) {
        if (errEl) {
          errEl.textContent = 'Please enter a Custom Label for this payment provider.';
          errEl.hidden = false;
        }
        $('biz-pay-custom-label')?.focus();
        return;
      }

      if (!accountNumber || !accountName) {
        if (errEl) {
          errEl.textContent = 'Please enter both an Account Number and Account Name.';
          errEl.hidden = false;
        }
        (!accountNumber ? $('biz-pay-number') : $('biz-pay-name'))?.focus();
        return;
      }

      if (!editingPaymentId && draftPayments.length >= MAX_PAYMENTS) {
        if (errEl) {
          errEl.textContent = `Maximum of ${MAX_PAYMENTS} payment cards reached.`;
          errEl.hidden = false;
        }
        return;
      }

      const qrUrl = draftPayQrUrl || '';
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
