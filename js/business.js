/**
 * M&N Card — Business Profile Mode Controller (v2.41 + v2.41.1 Services & Price List)
 * - Strictly renders all user-entered text via textContent (zero raw innerHTML).
 * - Validates inquiry/contact URLs strictly (https:, http:, mailto:, tel: only).
 * - Leaves Personal Mode completely untouched (body[data-profile-type="personal"]).
 */
(() => {
  'use strict';

  const MAX_SERVICES = 24;
  const MAX_PAYMENTS = 12;
  const COLLAPSE_LIMIT = 4;

  let currentMeta = null;
  let profileType = 'personal';
  let activeCategory = 'All';
  let isServicesExpanded = false;
  let activeTab = 'info';
  let editingServiceId = null;
  let editingPaymentId = null;
  let draftServices = [];
  let draftPayments = [];
  let draftQrUrl = '';
  let lastTriggerEl = null;

  const $ = (id) => document.getElementById(id);

  const showToast = (msg) => {
    window.ProfileUI?.showToast?.(msg);
  };

  const copySafe = async (text) => {
    if (window.ProfileUI?.copyText) {
      return window.ProfileUI.copyText(text);
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback failed silently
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

  const makeSvgIcon = (pathD, { viewBox = '0 0 24 24', strokeWidth = '1.85' } = {}) => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', strokeWidth);
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const paths = Array.isArray(pathD) ? pathD : [pathD];
    paths.forEach((d) => {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    });
    return svg;
  };

  const hasAnyInquiryChannel = (meta) => Boolean(
    sanitizeUrl(meta?.bookingUrl, true) ||
    (meta?.email && meta.email.trim()) ||
    sanitizePhoneForTel(meta?.phone)
  );

  const handleServiceInquiry = async (service) => {
    if (!currentMeta) return;
    const bizName = currentMeta.businessName || document.getElementById('hero-title')?.textContent?.trim() || 'there';
    const message = `Hi ${bizName}! I'd like to inquire about: ${service.name} (${service.price}).`;

    const bookingUrl = sanitizeUrl(currentMeta.bookingUrl, true);
    const email = (currentMeta.email || '').trim();
    const tel = sanitizePhoneForTel(currentMeta.phone);

    if (bookingUrl) {
      if (isMessengerOrWhatsApp(bookingUrl)) {
        const copied = await copySafe(message);
        const target = appendTextQuery(bookingUrl, message);
        window.open(target, '_blank', 'noopener,noreferrer');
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
      const subject = `Inquiry: ${service.name}`;
      window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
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

  /* ------------------------------------------------------------------------
     Render Business Info Card (#business-info)
     ------------------------------------------------------------------------ */
  const renderBusinessInfo = (meta) => {
    const infoSec = $('business-info');
    if (!infoSec) return;

    const heading = $('biz-info-heading');
    const catPill = $('biz-category-pill');
    const tagline = $('biz-tagline');
    const chipsWrap = $('biz-meta-chips');
    const actionsWrap = $('biz-quick-actions');
    const primaryCta = $('biz-primary-cta');
    const callCta = $('biz-call-cta');
    const emailCta = $('biz-email-cta');
    const webCta = $('biz-web-cta');

    if (heading) heading.textContent = meta.businessName || 'Business Profile';
    if (catPill) {
      catPill.textContent = meta.category || '';
      catPill.hidden = !meta.category;
    }
    if (tagline) {
      tagline.textContent = meta.tagline || '';
      tagline.hidden = !meta.tagline;
    }

    if (chipsWrap) {
      chipsWrap.textContent = '';
      const chips = [];
      if (meta.location) chips.push({ icon: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z', text: meta.location });
      if (meta.hours) chips.push({ icon: 'M12 6v6l4 2', circle: true, text: meta.hours });
      chips.forEach((item) => {
        const pill = document.createElement('span');
        pill.className = 'biz-meta-chip';
        const svg = makeSvgIcon(item.icon);
        if (item.circle) {
          const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          c.setAttribute('cx', '12');
          c.setAttribute('cy', '12');
          c.setAttribute('r', '9');
          svg.appendChild(c);
        }
        const txt = document.createElement('span');
        txt.textContent = item.text;
        pill.append(svg, txt);
        chipsWrap.appendChild(pill);
      });
      chipsWrap.hidden = chips.length === 0;
    }

    const bookingUrl = sanitizeUrl(meta.bookingUrl, true);
    const tel = sanitizePhoneForTel(meta.phone);
    const email = (meta.email || '').trim();
    const website = sanitizeUrl(meta.website, false);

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
    if (emailCta) {
      emailCta.hidden = !email;
      if (email) emailCta.href = `mailto:${encodeURIComponent(email)}`;
    }
    if (webCta) {
      webCta.hidden = !website;
      if (website) webCta.href = website;
    }

    const hasAnyAction = Boolean(bookingUrl || tel || email || website);
    if (actionsWrap) actionsWrap.hidden = !hasAnyAction;

    const hasAnyContent = Boolean(meta.businessName || meta.tagline || meta.category || meta.location || meta.hours || hasAnyAction);
    infoSec.hidden = isViewMode() && !hasAnyContent;
  };

  /* ------------------------------------------------------------------------
     Render Services & Price List Card (#business-services — v2.41.1)
     ------------------------------------------------------------------------ */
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

    if (titleEl) titleEl.textContent = meta.servicesTitle || 'Services & Price List';
    if (countEl) countEl.textContent = String(services.length);
    if (editLabel) editLabel.textContent = services.length > 0 ? 'Edit' : '+ Add';

    // Hide entire section from public visitors when empty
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

    // Distinct non-empty categories (show filter chips ONLY when 2+ categories exist)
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
        const allCats = ['All', ...uniqueCats];
        allCats.forEach((cat) => {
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
      const card = document.createElement('article');
      card.className = 'biz-service-item';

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
      card.appendChild(topRow);

      if (service.description) {
        const descEl = document.createElement('p');
        descEl.className = 'biz-service-desc';
        descEl.textContent = service.description;
        card.appendChild(descEl);
      }

      const hasBottomMeta = Boolean(service.category || canInquire);
      if (hasBottomMeta) {
        const bottomRow = document.createElement('div');
        bottomRow.className = 'biz-service-bottom';

        const catLabel = document.createElement('span');
        catLabel.className = 'biz-service-cat-label';
        catLabel.textContent = service.category || '';
        bottomRow.appendChild(catLabel);

        if (canInquire) {
          const inquireBtn = document.createElement('button');
          inquireBtn.type = 'button';
          inquireBtn.className = 'biz-service-inquire';
          inquireBtn.textContent = 'Inquire →';
          inquireBtn.setAttribute('aria-label', `Inquire about ${service.name} (${service.price})`);
          inquireBtn.addEventListener('click', () => handleServiceInquiry(service));
          bottomRow.appendChild(inquireBtn);
        }

        card.appendChild(bottomRow);
      }

      listEl.appendChild(card);
    });

    if (toggleBtn) {
      if (filtered.length > COLLAPSE_LIMIT) {
        toggleBtn.hidden = false;
        toggleBtn.setAttribute('aria-expanded', String(isServicesExpanded));
        toggleBtn.textContent = isServicesExpanded ? 'Show less' : `View all ${filtered.length} services`;
      } else {
        toggleBtn.hidden = true;
      }
    }
  };

  /* ------------------------------------------------------------------------
     Render Payment & QR Card (#business-payments)
     ------------------------------------------------------------------------ */
  const renderPaymentsCard = (meta) => {
    const sec = $('business-payments');
    const layout = $('biz-payments-layout');
    const listEl = $('biz-payments-list');
    const qrCard = $('biz-qr-card');
    const qrImg = $('biz-qr-img');
    const emptyEl = $('biz-payments-empty');
    if (!sec || !listEl) return;

    const payments = Array.isArray(meta.payments) ? meta.payments : [];
    const hasQr = Boolean(meta.qrImageUrl);
    const viewOnly = isViewMode();

    if (payments.length === 0 && !hasQr) {
      sec.hidden = viewOnly;
      if (layout) layout.hidden = true;
      if (emptyEl) emptyEl.hidden = viewOnly;
      return;
    }

    sec.hidden = false;
    if (emptyEl) emptyEl.hidden = true;
    if (layout) layout.hidden = false;

    listEl.textContent = '';
    listEl.hidden = payments.length === 0;
    payments.forEach((p) => {
      const row = document.createElement('div');
      row.className = 'biz-payment-item';

      const copy = document.createElement('div');
      copy.className = 'biz-payment-copy';

      const methodEl = document.createElement('span');
      methodEl.className = 'biz-payment-method';
      methodEl.textContent = p.method;
      copy.appendChild(methodEl);

      if (p.accountNumber) {
        const numEl = document.createElement('span');
        numEl.className = 'biz-payment-number';
        numEl.textContent = p.accountNumber;
        copy.appendChild(numEl);
      }
      if (p.accountName) {
        const holderEl = document.createElement('span');
        holderEl.className = 'biz-payment-holder';
        holderEl.textContent = p.accountName;
        copy.appendChild(holderEl);
      }
      if (p.notes) {
        const notesEl = document.createElement('span');
        notesEl.className = 'biz-payment-notes';
        notesEl.textContent = p.notes;
        copy.appendChild(notesEl);
      }

      row.appendChild(copy);

      if (p.accountNumber) {
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'biz-payment-copy-btn';
        copyBtn.textContent = 'Copy';
        copyBtn.setAttribute('aria-label', `Copy ${p.method} account number`);
        copyBtn.addEventListener('click', async () => {
          const ok = await copySafe(p.accountNumber);
          showToast(ok ? `${p.method} number copied!` : 'Please select and copy manually.');
        });
        row.appendChild(copyBtn);
      }

      listEl.appendChild(row);
    });

    if (qrCard && qrImg) {
      if (hasQr) {
        qrImg.src = meta.qrImageUrl;
        qrCard.hidden = false;
      } else {
        qrImg.removeAttribute('src');
        qrCard.hidden = true;
      }
    }
  };

  const renderAllBusiness = (meta) => {
    currentMeta = meta;
    if (profileType !== 'business') return;
    renderBusinessInfo(meta);
    renderServicesCard(meta);
    renderPaymentsCard(meta);
    try {
      window.dispatchEvent(new CustomEvent('mn:business-rendered', {
        detail: {
          hasServices: Boolean(meta.services?.length),
          hasPayments: Boolean(meta.payments?.length || meta.qrImageUrl),
          profileType,
        },
      }));
    } catch {
      // Ignore
    }
  };

  /* ------------------------------------------------------------------------
     3-Tab Business Editor Modal (#business-modal)
     ------------------------------------------------------------------------ */
  const setModalTab = (tabKey) => {
    activeTab = tabKey === 'services' || tabKey === 'payments' ? tabKey : 'info';
    const tabs = [
      { key: 'info', btn: $('biz-tab-info'), panel: $('biz-panel-info') },
      { key: 'services', btn: $('biz-tab-services'), panel: $('biz-panel-services') },
      { key: 'payments', btn: $('biz-tab-payments'), panel: $('biz-panel-payments') },
    ];
    tabs.forEach((t) => {
      const active = t.key === activeTab;
      if (t.btn) {
        t.btn.classList.toggle('is-active', active);
        t.btn.setAttribute('aria-selected', String(active));
      }
      if (t.panel) t.panel.hidden = !active;
    });
  };

  const resetServiceForm = () => {
    editingServiceId = null;
    if ($('biz-svc-subform-title')) $('biz-svc-subform-title').textContent = 'Add Service or Price Item';
    if ($('biz-svc-name')) $('biz-svc-name').value = '';
    if ($('biz-svc-price')) $('biz-svc-price').value = '';
    if ($('biz-svc-desc')) $('biz-svc-desc').value = '';
    if ($('biz-svc-cat')) $('biz-svc-cat').value = '';
    if ($('biz-svc-badge')) $('biz-svc-badge').value = '';
    if ($('biz-svc-save-btn')) $('biz-svc-save-btn').textContent = '+ Add Item';
    if ($('biz-svc-cancel-edit-btn')) $('biz-svc-cancel-edit-btn').hidden = true;
    if ($('biz-svc-error')) { $('biz-svc-error').hidden = true; $('biz-svc-error').textContent = ''; }
  };

  const resetPaymentForm = () => {
    editingPaymentId = null;
    if ($('biz-pay-subform-title')) $('biz-pay-subform-title').textContent = 'Add Payment Account';
    if ($('biz-pay-method')) $('biz-pay-method').value = '';
    if ($('biz-pay-number')) $('biz-pay-number').value = '';
    if ($('biz-pay-name')) $('biz-pay-name').value = '';
    if ($('biz-pay-notes')) $('biz-pay-notes').value = '';
    if ($('biz-pay-save-btn')) $('biz-pay-save-btn').textContent = '+ Add Account';
    if ($('biz-pay-cancel-edit-btn')) $('biz-pay-cancel-edit-btn').hidden = true;
    if ($('biz-pay-error')) { $('biz-pay-error').hidden = true; $('biz-pay-error').textContent = ''; }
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
      empty.textContent = 'No services added yet.';
      listEl.appendChild(empty);
      return;
    }

    draftServices.forEach((svc, idx) => {
      const row = document.createElement('div');
      row.className = 'biz-editor-row';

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
          if ($('biz-svc-subform-title')) $('biz-svc-subform-title').textContent = 'Edit Service Item';
          if ($('biz-svc-name')) $('biz-svc-name').value = svc.name;
          if ($('biz-svc-price')) $('biz-svc-price').value = svc.price;
          if ($('biz-svc-desc')) $('biz-svc-desc').value = svc.description || '';
          if ($('biz-svc-cat')) $('biz-svc-cat').value = svc.category || '';
          if ($('biz-svc-badge')) $('biz-svc-badge').value = svc.badge || '';
          if ($('biz-svc-save-btn')) $('biz-svc-save-btn').textContent = 'Update Item';
          if ($('biz-svc-cancel-edit-btn')) $('biz-svc-cancel-edit-btn').hidden = false;
          if ($('biz-svc-error')) $('biz-svc-error').hidden = true;
          $('biz-svc-name')?.focus();
        }),
        mkBtn(`Delete ${svc.name}`, 'Delete', false, async () => {
          draftServices = draftServices.filter((item) => item.id !== svc.id);
          if (editingServiceId === svc.id) resetServiceForm();
          renderServicesEditorList();
          await persistDraftSlice({
            servicesTitle: ($('biz-in-services-title')?.value || '').trim(),
            services: draftServices,
          }, 'Service removed');
        }, true),
      );

      row.append(info, actions);
      listEl.appendChild(row);
    });
  };

  const renderPaymentsEditorList = () => {
    const listEl = $('biz-pay-editor-list');
    if (!listEl) return;
    listEl.textContent = '';

    draftPayments.forEach((pay) => {
      const row = document.createElement('div');
      row.className = 'biz-editor-row';

      const info = document.createElement('div');
      info.className = 'biz-editor-row__copy';
      const title = document.createElement('strong');
      title.textContent = pay.method;
      const meta = document.createElement('span');
      meta.textContent = [pay.accountNumber, pay.accountName].filter(Boolean).join(' · ');
      info.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'biz-editor-row__actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'biz-row-btn';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => {
        editingPaymentId = pay.id;
        if ($('biz-pay-subform-title')) $('biz-pay-subform-title').textContent = 'Edit Payment Account';
        if ($('biz-pay-method')) $('biz-pay-method').value = pay.method;
        if ($('biz-pay-number')) $('biz-pay-number').value = pay.accountNumber;
        if ($('biz-pay-name')) $('biz-pay-name').value = pay.accountName || '';
        if ($('biz-pay-notes')) $('biz-pay-notes').value = pay.notes || '';
        if ($('biz-pay-save-btn')) $('biz-pay-save-btn').textContent = 'Update Account';
        if ($('biz-pay-cancel-edit-btn')) $('biz-pay-cancel-edit-btn').hidden = false;
        $('biz-pay-method')?.focus();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'biz-row-btn is-danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', async () => {
        draftPayments = draftPayments.filter((item) => item.id !== pay.id);
        if (editingPaymentId === pay.id) resetPaymentForm();
        renderPaymentsEditorList();
        await persistDraftSlice({ payments: draftPayments, qrImageUrl: draftQrUrl }, 'Account removed');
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

    // Populate Info Tab
    if ($('biz-in-name')) $('biz-in-name').value = currentMeta.businessName || '';
    if ($('biz-in-tagline')) $('biz-in-tagline').value = currentMeta.tagline || '';
    if ($('biz-in-category')) $('biz-in-category').value = currentMeta.category || '';
    if ($('biz-in-hours')) $('biz-in-hours').value = currentMeta.hours || '';
    if ($('biz-in-location')) $('biz-in-location').value = currentMeta.location || '';
    if ($('biz-in-phone')) $('biz-in-phone').value = currentMeta.phone || '';
    if ($('biz-in-email')) $('biz-in-email').value = currentMeta.email || '';
    if ($('biz-in-booking')) $('biz-in-booking').value = currentMeta.bookingUrl || '';
    if ($('biz-in-website')) $('biz-in-website').value = currentMeta.website || '';
    if ($('biz-info-error')) { $('biz-info-error').hidden = true; $('biz-info-error').textContent = ''; }

    // Populate Services Tab
    if ($('biz-in-services-title')) $('biz-in-services-title').value = currentMeta.servicesTitle || 'Services & Price List';
    draftServices = (currentMeta.services || []).map((s) => ({ ...s }));
    resetServiceForm();
    renderServicesEditorList();

    // Populate Payments Tab
    draftPayments = (currentMeta.payments || []).map((p) => ({ ...p }));
    draftQrUrl = currentMeta.qrImageUrl || '';
    if ($('biz-in-qr-url')) $('biz-in-qr-url').value = /^https?:/i.test(draftQrUrl) ? draftQrUrl : '';
    if ($('biz-qr-clear-btn')) $('biz-qr-clear-btn').hidden = !draftQrUrl;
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

    if (rawWebsite && !sanitizeUrl(rawWebsite, false)) {
      setModalTab('info');
      if (infoErr) {
        infoErr.textContent = 'Enter a valid https:// or http:// website URL.';
        infoErr.hidden = false;
      }
      $('biz-in-website')?.focus();
      return;
    }

    const typedQrUrl = ($('biz-in-qr-url')?.value || '').trim();
    if (typedQrUrl) {
      const safeTyped = sanitizeUrl(typedQrUrl, false);
      if (safeTyped) draftQrUrl = safeTyped;
    }

    const patch = {
      businessName: ($('biz-in-name')?.value || '').trim(),
      tagline: ($('biz-in-tagline')?.value || '').trim(),
      category: ($('biz-in-category')?.value || '').trim(),
      hours: ($('biz-in-hours')?.value || '').trim(),
      location: ($('biz-in-location')?.value || '').trim(),
      phone: ($('biz-in-phone')?.value || '').trim(),
      email: ($('biz-in-email')?.value || '').trim(),
      bookingUrl: rawBooking,
      website: rawWebsite,
      servicesTitle: ($('biz-in-services-title')?.value || '').trim() || 'Services & Price List',
      services: draftServices,
      payments: draftPayments,
      qrImageUrl: draftQrUrl,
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

    $('close-business-modal-btn')?.addEventListener('click', closeBusinessModal);
    $('biz-modal-cancel-btn')?.addEventListener('click', closeBusinessModal);
    $('business-backdrop')?.addEventListener('click', closeBusinessModal);
    $('biz-modal-save-btn')?.addEventListener('click', saveWholeBusinessModal);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('business-modal') && !$('business-modal').hidden) {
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
          errEl.textContent = `Maximum of ${MAX_SERVICES} services reached.`;
          errEl.hidden = false;
        }
        return;
      }

      if (editingServiceId) {
        draftServices = draftServices.map((s) => (
          s.id === editingServiceId ? { ...s, name, price, description, category, badge } : s
        ));
      } else {
        draftServices = [
          ...draftServices,
          { id: window.BusinessStore.makeId('svc'), name, price, description, category, badge },
        ];
      }

      resetServiceForm();
      renderServicesEditorList();
      await persistDraftSlice({
        servicesTitle: ($('biz-in-services-title')?.value || '').trim() || 'Services & Price List',
        services: draftServices,
      }, 'Saved');
    });

    $('biz-svc-cancel-edit-btn')?.addEventListener('click', resetServiceForm);

    // Add / Update payment account
    $('biz-pay-save-btn')?.addEventListener('click', async () => {
      const method = ($('biz-pay-method')?.value || '').trim().slice(0, 28);
      const accountNumber = ($('biz-pay-number')?.value || '').trim().slice(0, 48);
      const accountName = ($('biz-pay-name')?.value || '').trim().slice(0, 60);
      const notes = ($('biz-pay-notes')?.value || '').trim().slice(0, 120);
      const errEl = $('biz-pay-error');

      if (!method || !accountNumber) {
        if (errEl) {
          errEl.textContent = 'Please enter both a Payment Method and Account Number.';
          errEl.hidden = false;
        }
        (!method ? $('biz-pay-method') : $('biz-pay-number'))?.focus();
        return;
      }

      if (!editingPaymentId && draftPayments.length >= MAX_PAYMENTS) {
        if (errEl) {
          errEl.textContent = `Maximum of ${MAX_PAYMENTS} payment accounts reached.`;
          errEl.hidden = false;
        }
        return;
      }

      if (editingPaymentId) {
        draftPayments = draftPayments.map((p) => (
          p.id === editingPaymentId ? { ...p, method, accountNumber, accountName, notes } : p
        ));
      } else {
        draftPayments = [
          ...draftPayments,
          { id: window.BusinessStore.makeId('pay'), method, accountName, accountNumber, notes },
        ];
      }

      resetPaymentForm();
      renderPaymentsEditorList();
      await persistDraftSlice({ payments: draftPayments, qrImageUrl: draftQrUrl }, 'Saved');
    });

    $('biz-pay-cancel-edit-btn')?.addEventListener('click', resetPaymentForm);

    // QR image upload (local base64 preview or Supabase Storage when configured & owning)
    $('biz-qr-file-input')?.addEventListener('change', async (e) => {
      const file = e.target?.files?.[0];
      e.target.value = '';
      if (!file) return;
      if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
        showToast('Please choose a PNG, JPG, or WebP image.');
        return;
      }
      if (file.size > 1_500_000) {
        showToast('QR image must be under 1.5 MB.');
        return;
      }

      const ctx = window.AppCard?.state;
      if (ctx?.isSupabaseMode && ctx.canEdit && ctx.profile?.id && window.AppAuth?.uploadMediaBlob) {
        try {
          const url = await window.AppAuth.uploadMediaBlob(ctx.profile.id, 'business-qr', file);
          draftQrUrl = url;
          if ($('biz-in-qr-url')) $('biz-in-qr-url').value = url;
          if ($('biz-qr-clear-btn')) $('biz-qr-clear-btn').hidden = false;
          await persistDraftSlice({ qrImageUrl: draftQrUrl }, 'QR uploaded & saved!');
          return;
        } catch {
          showToast('Upload failed; using local preview.');
        }
      }

      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          draftQrUrl = reader.result;
          if ($('biz-in-qr-url')) $('biz-in-qr-url').value = '';
          if ($('biz-qr-clear-btn')) $('biz-qr-clear-btn').hidden = false;
          await persistDraftSlice({ qrImageUrl: draftQrUrl }, 'QR saved!');
        }
      };
      reader.readAsDataURL(file);
    });

    $('biz-qr-clear-btn')?.addEventListener('click', async () => {
      draftQrUrl = '';
      if ($('biz-in-qr-url')) $('biz-in-qr-url').value = '';
      if ($('biz-qr-clear-btn')) $('biz-qr-clear-btn').hidden = true;
      await persistDraftSlice({ qrImageUrl: '' }, 'QR removed');
    });

    window.addEventListener('mn:business-updated', (e) => {
      if (e?.detail && profileType === 'business') {
        renderAllBusiness(e.detail);
      }
    });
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
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
