/**
 * M&N Card — Admin Directory & Batch Claim Code Generator
 * Uses strict textContent / createElement DOM construction (zero raw innerHTML for data).
 */
(() => {
  'use strict';

  const THEMES = ['pastel-aura', 'midnight-velvet', 'matcha-cream', 'rose-quartz'];
  const THEME_LABELS = {
    'pastel-aura': 'Pastel Aura',
    'midnight-velvet': 'Midnight Velvet',
    'matcha-cream': 'Matcha Cream',
    'rose-quartz': 'Rose Quartz',
  };
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const state = {
    items: [],
    kpis: { total: 0, unclaimed: 0, active: 0, suspended: 0, unclaimedToday: 0 },
    filter: 'all',
    search: '',
    sort: 'newest',
    page: 1,
    pageSize: 15,
    total: 0,
    totalPages: 1,
    slotMode: 'single',
    lastCodes: [],
    configured: false,
    pendingConfirm: null,
  };

  let toastTimer = null;
  let searchTimer = null;

  const showToast = (msg) => {
    const el = document.getElementById('toast');
    if (!el) return;
    window.clearTimeout(toastTimer);
    el.textContent = msg;
    el.classList.add('is-visible');
    toastTimer = window.setTimeout(() => el.classList.remove('is-visible'), 2600);
  };

  const copyToClipboard = async (text) => {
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

  const createSvg = (paths, size = 16) => {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.9');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    paths.forEach(([tag, attrs]) => {
      const node = document.createElementNS(SVG_NS, tag);
      Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
      svg.appendChild(node);
    });
    return svg;
  };

  const formatDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(d);
  };

  const deriveInitials = (name) => {
    const cleaned = String(name || '').replace(/[^\p{L}\p{N}\s]+/gu, ' ').trim();
    if (!cleaned) return 'MN';
    const parts = cleaned.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  const cardUrl = (slug) => window.MNConfigUtils?.resolveCardUrl(slug) || `index.html?u=${encodeURIComponent(slug)}`;
  const cardRelUrl = (slug) => window.MNConfigUtils?.resolveCardRelativeUrl(slug) || `index.html?u=${encodeURIComponent(slug)}`;

  const escapeCsvCell = (val) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  document.addEventListener('DOMContentLoaded', async () => {
    const auth = window.AppAuth;
    const setupBanner = document.getElementById('admin-setup-banner');
    const errorBanner = document.getElementById('admin-error-banner');
    const tableBody = document.getElementById('admin-table-body');
    const mobileList = document.getElementById('admin-mobile-list');
    const emptyState = document.getElementById('admin-empty-state');
    const emptyTitle = document.getElementById('admin-empty-title');
    const emptySub = document.getElementById('admin-empty-sub');
    const paginationEl = document.getElementById('admin-pagination');
    const showingText = document.getElementById('admin-showing-text');
    const prevBtn = document.getElementById('admin-prev-page-btn');
    const nextBtn = document.getElementById('admin-next-page-btn');
    const searchInput = document.getElementById('admin-search-input');
    const sortSelect = document.getElementById('admin-sort-select');
    const contextMenu = document.getElementById('row-action-menu');

    // Slot Modal Elements
    const slotBackdrop = document.getElementById('slot-modal-backdrop');
    const slotModal = document.getElementById('slot-modal');
    const slotModalTitle = document.getElementById('slot-modal-title');
    const createSlotForm = document.getElementById('create-slot-form');
    const codesResultView = document.getElementById('codes-result-view');
    const codesResultList = document.getElementById('codes-result-list');
    const modeSingleBtn = document.getElementById('mode-single-btn');
    const modeBatchBtn = document.getElementById('mode-batch-btn');
    const singleFields = document.getElementById('single-fields');
    const batchFields = document.getElementById('batch-fields');
    const slugInput = document.getElementById('slot-slug-input');
    const batchPrefix = document.getElementById('batch-prefix-input');
    const batchStart = document.getElementById('batch-start-input');
    const batchQty = document.getElementById('batch-qty-input');
    const themeSelect = document.getElementById('slot-theme-select');
    const urlPreview = document.getElementById('slot-url-preview');
    const slotError = document.getElementById('slot-form-error');
    const generateBtn = document.getElementById('generate-slots-btn');

    // Confirm Modal Elements
    const confirmBackdrop = document.getElementById('confirm-modal-backdrop');
    const confirmModal = document.getElementById('confirm-modal');
    const confirmTitle = document.getElementById('confirm-modal-title');
    const confirmDesc = document.getElementById('confirm-modal-desc');
    const confirmCheckWrap = document.getElementById('confirm-checkbox-wrap');
    const confirmCheck = document.getElementById('confirm-extra-checkbox');
    const confirmCheckLabel = document.getElementById('confirm-checkbox-label');
    const confirmSlugTarget = document.getElementById('confirm-slug-target');
    const confirmSlugInput = document.getElementById('confirm-slug-input');
    const confirmError = document.getElementById('confirm-form-error');
    const confirmSubmitBtn = document.getElementById('confirm-submit-btn');
    const confirmForm = document.getElementById('confirm-action-form');
    const printSheet = document.getElementById('print-slips-sheet');

    // Theme Cycle
    document.getElementById('admin-theme-btn')?.addEventListener('click', () => {
      const cur = document.documentElement.dataset.theme || 'pastel-aura';
      const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem('profile_theme_v1', JSON.stringify({ themeId: next, updatedAt: new Date().toISOString() }));
      } catch {
        // Ignore
      }
      showToast(`Theme: ${THEME_LABELS[next]}`);
    });

    // Sign Out
    document.getElementById('admin-signout-btn')?.addEventListener('click', async () => {
      if (auth?.isConfigured()) {
        await auth.signOut();
      }
      window.location.href = 'login.html';
    });

    const closeContextMenu = () => {
      if (contextMenu) {
        contextMenu.hidden = true;
        contextMenu.textContent = '';
      }
    };

    document.addEventListener('click', (e) => {
      if (contextMenu && !contextMenu.hidden && !contextMenu.contains(e.target) && !e.target.closest('.admin-row-btn--more')) {
        closeContextMenu();
      }
    });

    const showError = (msg) => {
      if (!errorBanner) return;
      errorBanner.textContent = msg || '';
      errorBanner.hidden = !msg;
    };

    const renderKpis = () => {
      const { total, unclaimed, active, suspended, unclaimedToday } = state.kpis;
      document.getElementById('kpi-total').textContent = String(total);
      document.getElementById('kpi-unclaimed').textContent = String(unclaimed);
      document.getElementById('kpi-active').textContent = String(active);
      document.getElementById('kpi-suspended').textContent = String(suspended);

      const todayBadge = document.getElementById('kpi-unclaimed-today');
      if (todayBadge) {
        todayBadge.hidden = unclaimedToday <= 0;
        todayBadge.textContent = `+${unclaimedToday} today`;
      }

      const pct = total > 0 ? Math.round((active / total) * 100) : 0;
      const pctBadge = document.getElementById('kpi-active-pct');
      if (pctBadge) pctBadge.textContent = `${pct}% of total`;

      document.getElementById('count-all').textContent = String(total);
      document.getElementById('count-unclaimed').textContent = String(unclaimed);
      document.getElementById('count-active').textContent = String(active);
      document.getElementById('count-suspended').textContent = String(suspended);
    };

    const updateUrlPreview = () => {
      if (!urlPreview) return;
      if (state.slotMode === 'single') {
        const s = (slugInput?.value || 'mn-001').trim().toLowerCase() || 'mn-001';
        urlPreview.textContent = `Link: ${cardUrl(s)}`;
      } else {
        const prefix = (batchPrefix?.value || 'mn-').trim().toLowerCase();
        const startRaw = (batchStart?.value || '001').trim();
        const padLen = Math.max(1, startRaw.length);
        const startNum = Number.parseInt(startRaw, 10) || 1;
        const qty = Math.min(50, Math.max(1, Number.parseInt(batchQty?.value || '1', 10) || 1));
        const first = `${prefix}${String(startNum).padStart(padLen, '0')}`;
        const last = `${prefix}${String(startNum + qty - 1).padStart(padLen, '0')}`;
        urlPreview.textContent = qty === 1
          ? `Link: ?u=${first}`
          : `Links: ?u=${first} to ?u=${last} (${qty} slots)`;
      }
    };

    const setSlotMode = (mode) => {
      state.slotMode = mode === 'batch' ? 'batch' : 'single';
      const isBatch = state.slotMode === 'batch';
      modeSingleBtn?.classList.toggle('is-active', !isBatch);
      modeSingleBtn?.setAttribute('aria-selected', String(!isBatch));
      modeBatchBtn?.classList.toggle('is-active', isBatch);
      modeBatchBtn?.setAttribute('aria-selected', String(isBatch));
      if (singleFields) singleFields.hidden = isBatch;
      if (batchFields) batchFields.hidden = !isBatch;
      updateUrlPreview();
    };

    const openSlotModal = (mode = 'create') => {
      if (!slotModal || !slotBackdrop) return;
      slotBackdrop.hidden = false;
      slotModal.hidden = false;
      if (slotError) {
        slotError.textContent = '';
        slotError.hidden = true;
      }
      if (mode === 'codes') {
        if (slotModalTitle) slotModalTitle.textContent = 'One-Time Claim Codes';
        if (createSlotForm) createSlotForm.hidden = true;
        if (codesResultView) codesResultView.hidden = false;
      } else {
        if (slotModalTitle) slotModalTitle.textContent = 'Create Card Slots';
        if (createSlotForm) createSlotForm.hidden = false;
        if (codesResultView) codesResultView.hidden = true;
        updateUrlPreview();
      }
    };

    const closeSlotModal = () => {
      if (slotModal) slotModal.hidden = true;
      if (slotBackdrop) slotBackdrop.hidden = true;
    };

    const renderCodesResult = (cards) => {
      state.lastCodes = cards || [];
      if (!codesResultList) return;
      codesResultList.textContent = '';

      state.lastCodes.forEach((card) => {
        const row = document.createElement('div');
        row.className = 'admin-code-row';

        const slugEl = document.createElement('span');
        slugEl.className = 'admin-code-slug';
        slugEl.textContent = card.slug;

        const codeEl = document.createElement('span');
        codeEl.className = 'admin-code-pill';
        codeEl.textContent = card.claimCode;

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'admin-copy-btn';
        copyBtn.setAttribute('aria-label', `Copy claim code for ${card.slug}`);
        copyBtn.appendChild(createSvg([
          ['rect', { x: '9', y: '9', width: '13', height: '13', rx: '2', ry: '2' }],
          ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }],
        ]));
        copyBtn.addEventListener('click', async () => {
          const ok = await copyToClipboard(card.claimCode);
          if (ok) {
            copyBtn.classList.add('is-copied');
            copyBtn.textContent = '✓';
            window.setTimeout(() => {
              copyBtn.classList.remove('is-copied');
              copyBtn.textContent = '';
              copyBtn.appendChild(createSvg([
                ['rect', { x: '9', y: '9', width: '13', height: '13', rx: '2', ry: '2' }],
                ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }],
              ]));
            }, 1400);
          }
        });

        row.appendChild(slugEl);
        row.appendChild(codeEl);
        row.appendChild(copyBtn);
        codesResultList.appendChild(row);
      });

      openSlotModal('codes');
    };

    const openConfirmModal = ({ title, desc, slug, checkboxLabel, defaultChecked = true, submitLabel, onConfirm }) => {
      state.pendingConfirm = { slug, onConfirm };
      confirmTitle.textContent = title;
      confirmDesc.textContent = desc;
      confirmSlugTarget.textContent = slug;
      confirmSlugInput.value = '';
      confirmSubmitBtn.textContent = submitLabel || 'Confirm';
      confirmSubmitBtn.disabled = true;
      confirmError.textContent = '';
      confirmError.hidden = true;

      if (checkboxLabel) {
        confirmCheckWrap.hidden = false;
        confirmCheckLabel.textContent = checkboxLabel;
        confirmCheck.checked = defaultChecked;
      } else {
        confirmCheckWrap.hidden = true;
      }

      confirmBackdrop.hidden = false;
      confirmModal.hidden = false;
      confirmSlugInput.focus();
    };

    const closeConfirmModal = () => {
      state.pendingConfirm = null;
      confirmBackdrop.hidden = true;
      confirmModal.hidden = true;
    };

    confirmSlugInput?.addEventListener('input', () => {
      const target = state.pendingConfirm?.slug || '';
      confirmSubmitBtn.disabled = confirmSlugInput.value.trim().toLowerCase() !== target;
    });

    confirmForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.pendingConfirm) return;
      const typed = confirmSlugInput.value.trim().toLowerCase();
      if (typed !== state.pendingConfirm.slug) return;
      confirmSubmitBtn.disabled = true;
      confirmError.hidden = true;
      try {
        await state.pendingConfirm.onConfirm(typed, Boolean(confirmCheck.checked));
        closeConfirmModal();
      } catch (err) {
        confirmError.textContent = err?.message || 'Action failed.';
        confirmError.hidden = false;
        confirmSubmitBtn.disabled = false;
      }
    });

    document.getElementById('close-confirm-modal-btn')?.addEventListener('click', closeConfirmModal);
    document.getElementById('confirm-cancel-btn')?.addEventListener('click', closeConfirmModal);
    confirmBackdrop?.addEventListener('click', closeConfirmModal);

    // Build Row Context Menu
    const openRowMenu = (anchorBtn, item) => {
      if (!contextMenu) return;
      contextMenu.textContent = '';

      const addMenuItem = (label, onClick, isDanger = false) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = isDanger ? 'admin-menu-item is-danger' : 'admin-menu-item';
        b.setAttribute('role', 'menuitem');
        b.textContent = label;
        b.addEventListener('click', async () => {
          closeContextMenu();
          await onClick();
        });
        contextMenu.appendChild(b);
      };

      if (item.status === 'active') {
        addMenuItem('Suspend Card', () => runAction({ action: 'set_status', profileId: item.id, status: 'suspended' }, 'Card suspended.'));
        addMenuItem(
          item.isVerified ? 'Remove Verified Badge' : 'Verify Badge',
          () => runAction({ action: 'toggle_verified', profileId: item.id }, 'Verification updated.'),
        );
        addMenuItem('Send Password Reset', () => runAction({
          action: 'send_reset',
          profileId: item.id,
          redirectTo: `${window.MNConfigUtils.resolveBaseUrl()}login.html`,
        }, 'Password reset email sent.'));
        addMenuItem('Reset to Unclaimed', () => {
          openConfirmModal({
            title: 'Reset to Unclaimed',
            desc: `This unlinks the current owner from "${item.slug}" and generates a fresh one-time Claim Code.`,
            slug: item.slug,
            checkboxLabel: 'Clear card content & uploaded media files',
            defaultChecked: true,
            submitLabel: 'Reset Card',
            onConfirm: async (confirmSlug, clearContent) => {
              const res = await auth.invokeFunction('admin-card-actions', {
                action: 'reset_to_unclaimed',
                profileId: item.id,
                confirmSlug,
                clearContent,
              }, { requireAuth: true });
              if (!res.ok) throw new Error(res.error);
              await loadCards();
              renderCodesResult([{ slug: res.slug, claimCode: res.claimCode }]);
              showToast('Card reset with a new claim code.');
            },
          });
        }, true);
      } else if (item.status === 'suspended') {
        addMenuItem('View Card', () => window.open(cardRelUrl(item.slug), '_blank', 'noopener'));
        addMenuItem('Reset to Unclaimed', () => {
          openConfirmModal({
            title: 'Reset to Unclaimed',
            desc: `Unlink owner from "${item.slug}" and generate a new one-time Claim Code.`,
            slug: item.slug,
            checkboxLabel: 'Clear card content & uploaded media files',
            defaultChecked: true,
            submitLabel: 'Reset Card',
            onConfirm: async (confirmSlug, clearContent) => {
              const res = await auth.invokeFunction('admin-card-actions', {
                action: 'reset_to_unclaimed',
                profileId: item.id,
                confirmSlug,
                clearContent,
              }, { requireAuth: true });
              if (!res.ok) throw new Error(res.error);
              await loadCards();
              renderCodesResult([{ slug: res.slug, claimCode: res.claimCode }]);
            },
          });
        }, true);
      }

      if (item.role !== 'admin') {
        addMenuItem('Delete Card', () => {
          openConfirmModal({
            title: 'Delete Card Slot',
            desc: `Permanently delete "${item.slug}", all its content, and uploaded media files. This cannot be undone.`,
            slug: item.slug,
            checkboxLabel: item.userId ? 'Also delete owner login if unused' : '',
            defaultChecked: false,
            submitLabel: 'Delete Permanently',
            onConfirm: async (confirmSlug, deleteAuthUser) => {
              const res = await auth.invokeFunction('admin-card-actions', {
                action: 'delete_card',
                profileId: item.id,
                confirmSlug,
                deleteAuthUser,
              }, { requireAuth: true });
              if (!res.ok) throw new Error(res.error);
              showToast(`Deleted ${res.deletedSlug}.`);
              await loadCards();
            },
          });
        }, true);
      }

      contextMenu.hidden = false;
      const rect = anchorBtn.getBoundingClientRect();
      const menuRect = contextMenu.getBoundingClientRect();
      const left = Math.max(12, Math.min(window.innerWidth - menuRect.width - 12, rect.right - menuRect.width));
      const top = Math.min(window.innerHeight - menuRect.height - 12, rect.bottom + 6);
      contextMenu.style.left = `${left}px`;
      contextMenu.style.top = `${Math.max(12, top)}px`;
    };

    const runAction = async (payload, successMsg) => {
      const res = await auth.invokeFunction('admin-card-actions', payload, { requireAuth: true });
      if (!res.ok) {
        showError(res.error || 'Action failed.');
        return;
      }
      showError('');
      if (successMsg) showToast(successMsg);
      await loadCards();
    };

    const buildStatusPill = (status) => {
      const pill = document.createElement('span');
      pill.className = `admin-status-pill is-${status}`;
      pill.textContent = status === 'active' ? 'Active' : status === 'suspended' ? 'Suspended' : 'Unclaimed';
      return pill;
    };

    const buildOwnerNode = (item) => {
      if (!item.userId && item.status === 'unclaimed') {
        const span = document.createElement('span');
        span.className = 'admin-unassigned';
        span.textContent = 'Unassigned slot —';
        return span;
      }
      const wrap = document.createElement('div');
      wrap.className = 'admin-owner-cell';
      const initials = document.createElement('span');
      initials.className = 'admin-owner-initials';
      initials.textContent = deriveInitials(item.displayName);

      const meta = document.createElement('div');
      meta.className = 'admin-owner-meta';
      const name = document.createElement('span');
      name.className = 'admin-owner-name';
      name.textContent = item.displayName || 'M&N Card';
      if (item.isVerified) {
        const badge = document.createElement('span');
        badge.className = 'admin-verified-dot';
        badge.setAttribute('title', 'Verified Card');
        badge.appendChild(createSvg([
          ['circle', { cx: '12', cy: '12', r: '10' }],
          ['path', { d: 'm9 12 2 2 4-4' }],
        ], 15));
        name.appendChild(badge);
      }
      meta.appendChild(name);

      if (item.ownerEmail) {
        const email = document.createElement('span');
        email.className = 'admin-owner-email';
        email.textContent = item.ownerEmail;
        meta.appendChild(email);
      }

      wrap.appendChild(initials);
      wrap.appendChild(meta);
      return wrap;
    };

    const buildActionsNode = (item) => {
      const wrap = document.createElement('div');
      wrap.className = 'admin-actions-cell';

      if (item.status === 'unclaimed') {
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'admin-row-btn';
        copyBtn.textContent = 'Copy Link';
        copyBtn.addEventListener('click', async () => {
          const ok = await copyToClipboard(cardUrl(item.slug));
          showToast(ok ? `Copied ?u=${item.slug}` : 'Could not copy link.');
        });
        wrap.appendChild(copyBtn);

        const regenBtn = document.createElement('button');
        regenBtn.type = 'button';
        regenBtn.className = 'admin-row-btn';
        regenBtn.textContent = 'Regen Code';
        regenBtn.addEventListener('click', async () => {
          const res = await auth.invokeFunction('admin-card-actions', {
            action: 'regen_code',
            profileId: item.id,
          }, { requireAuth: true });
          if (!res.ok) {
            showError(res.error);
            return;
          }
          renderCodesResult([{ slug: res.slug, claimCode: res.claimCode }]);
        });
        wrap.appendChild(regenBtn);
      } else if (item.status === 'active') {
        const viewLink = document.createElement('a');
        viewLink.className = 'admin-row-btn';
        viewLink.href = cardRelUrl(item.slug);
        viewLink.target = '_blank';
        viewLink.rel = 'noopener';
        viewLink.textContent = 'View';
        wrap.appendChild(viewLink);
      } else if (item.status === 'suspended') {
        const reactivateBtn = document.createElement('button');
        reactivateBtn.type = 'button';
        reactivateBtn.className = 'admin-row-btn';
        reactivateBtn.textContent = 'Reactivate';
        reactivateBtn.addEventListener('click', () =>
          runAction({ action: 'set_status', profileId: item.id, status: 'active' }, 'Card reactivated.')
        );
        wrap.appendChild(reactivateBtn);
      }

      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'admin-row-btn admin-row-btn--more';
      moreBtn.setAttribute('aria-label', `More actions for ${item.slug}`);
      moreBtn.textContent = '⋯';
      moreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openRowMenu(moreBtn, item);
      });
      wrap.appendChild(moreBtn);
      return wrap;
    };

    const renderDirectory = () => {
      renderKpis();
      if (tableBody) tableBody.textContent = '';
      if (mobileList) mobileList.textContent = '';

      const isEmpty = state.items.length === 0;
      if (emptyState) emptyState.hidden = !isEmpty;
      if (paginationEl) paginationEl.hidden = isEmpty;

      if (isEmpty) {
        if (emptyTitle) emptyTitle.textContent = state.configured ? 'No matching card slots' : 'Ready when Supabase connects';
        if (emptySub) {
          emptySub.textContent = state.configured
            ? 'Try a different filter/search, or create a new NFC/QR card slot.'
            : 'Update js/config.js with your Supabase URL and anon key to load live inventory.';
        }
        return;
      }

      state.items.forEach((item) => {
        const activityText = item.claimedAt
          ? `Claimed ${formatDate(item.claimedAt)}`
          : `Created ${formatDate(item.createdAt)}`;

        // Desktop table row
        if (tableBody) {
          const tr = document.createElement('tr');

          const tdSlot = document.createElement('td');
          const slotWrap = document.createElement('div');
          slotWrap.className = 'admin-slot-cell';
          const code = document.createElement('span');
          code.className = 'admin-slug-code';
          code.textContent = item.slug;
          const linkIcon = document.createElement('a');
          linkIcon.className = 'admin-slug-link';
          linkIcon.href = cardRelUrl(item.slug);
          linkIcon.target = '_blank';
          linkIcon.rel = 'noopener';
          linkIcon.setAttribute('aria-label', `Open card ${item.slug}`);
          linkIcon.appendChild(createSvg([
            ['path', { d: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71' }],
            ['path', { d: 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71' }],
          ], 14));
          slotWrap.appendChild(code);
          slotWrap.appendChild(linkIcon);
          tdSlot.appendChild(slotWrap);

          const tdOwner = document.createElement('td');
          tdOwner.appendChild(buildOwnerNode(item));

          const tdStatus = document.createElement('td');
          tdStatus.appendChild(buildStatusPill(item.status));

          const tdActivity = document.createElement('td');
          const actSpan = document.createElement('span');
          actSpan.className = 'admin-activity-text';
          actSpan.textContent = activityText;
          tdActivity.appendChild(actSpan);

          const tdAction = document.createElement('td');
          tdAction.className = 'col-action';
          tdAction.appendChild(buildActionsNode(item));

          tr.append(tdSlot, tdOwner, tdStatus, tdActivity, tdAction);
          tableBody.appendChild(tr);
        }

        // Mobile stacked Bento card
        if (mobileList) {
          const card = document.createElement('article');
          card.className = 'admin-mobile-card';

          const top = document.createElement('div');
          top.className = 'admin-mobile-card__top';
          const code = document.createElement('span');
          code.className = 'admin-slug-code';
          code.textContent = item.slug;
          top.append(code, buildStatusPill(item.status));

          const mid = buildOwnerNode(item);
          const act = document.createElement('span');
          act.className = 'admin-activity-text';
          act.textContent = activityText;

          const bottom = document.createElement('div');
          bottom.className = 'admin-mobile-card__actions';
          bottom.appendChild(buildActionsNode(item));

          card.append(top, mid, act, bottom);
          mobileList.appendChild(card);
        }
      });

      const startIdx = (state.page - 1) * state.pageSize + 1;
      const endIdx = Math.min(state.total, startIdx + state.items.length - 1);
      if (showingText) showingText.textContent = `Showing ${startIdx}–${endIdx} of ${state.total} cards`;
      if (prevBtn) prevBtn.disabled = state.page <= 1;
      if (nextBtn) nextBtn.disabled = state.page >= state.totalPages;
    };

    const loadCards = async () => {
      if (!state.configured) {
        renderDirectory();
        return;
      }
      const res = await auth.invokeFunction('admin-card-actions', {
        action: 'list_cards',
        search: state.search,
        status: state.filter,
        sort: state.sort,
        page: state.page,
        pageSize: state.pageSize,
      }, { requireAuth: true });

      if (!res.ok) {
        showError(res.error || 'Could not load cards.');
        return;
      }
      showError('');
      state.items = res.items || [];
      state.kpis = res.kpis || state.kpis;
      state.total = res.pagination?.total ?? state.items.length;
      state.totalPages = res.pagination?.totalPages ?? 1;
      state.page = res.pagination?.page ?? 1;
      renderDirectory();
    };

    // Wire UI Events
    document.getElementById('open-create-slot-btn')?.addEventListener('click', () => openSlotModal('create'));
    document.getElementById('admin-empty-create-btn')?.addEventListener('click', () => openSlotModal('create'));
    document.getElementById('close-slot-modal-btn')?.addEventListener('click', closeSlotModal);
    document.getElementById('codes-done-btn')?.addEventListener('click', closeSlotModal);
    slotBackdrop?.addEventListener('click', closeSlotModal);

    modeSingleBtn?.addEventListener('click', () => setSlotMode('single'));
    modeBatchBtn?.addEventListener('click', () => setSlotMode('batch'));
    [slugInput, batchPrefix, batchStart, batchQty].forEach((el) => {
      el?.addEventListener('input', updateUrlPreview);
    });

    createSlotForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.configured) {
        slotError.textContent = 'Supabase is not configured yet — update js/config.js.';
        slotError.hidden = false;
        return;
      }
      slotError.hidden = true;

      let payload;
      if (state.slotMode === 'single') {
        const slug = (slugInput?.value || '').trim().toLowerCase();
        if (!slug) {
          slotError.textContent = 'Please enter a slug (e.g. mn-023).';
          slotError.hidden = false;
          slugInput?.focus();
          return;
        }
        payload = { mode: 'single', slug, starterTheme: themeSelect?.value || 'pastel-aura' };
      } else {
        const prefix = (batchPrefix?.value || 'mn-').trim().toLowerCase();
        const startRaw = (batchStart?.value || '001').trim();
        const qty = Number.parseInt(batchQty?.value || '1', 10);
        payload = {
          mode: 'batch',
          prefix,
          startNumber: Number.parseInt(startRaw, 10),
          padLength: Math.max(1, startRaw.length),
          quantity: qty,
          starterTheme: themeSelect?.value || 'pastel-aura',
        };
      }

      generateBtn.disabled = true;
      generateBtn.setAttribute('aria-busy', 'true');
      generateBtn.textContent = 'Generating...';

      const res = await auth.invokeFunction('admin-create-card', payload, { requireAuth: true });
      generateBtn.disabled = false;
      generateBtn.setAttribute('aria-busy', 'false');
      generateBtn.textContent = 'Generate Card Slot(s)';

      if (!res.ok) {
        slotError.textContent = res.error || 'Could not create card slot(s).';
        slotError.hidden = false;
        return;
      }

      if (slugInput) slugInput.value = '';
      await loadCards();
      renderCodesResult(res.cards || []);
    });

    // Export CSV (never puts Claim Code inside URL column)
    document.getElementById('export-csv-btn')?.addEventListener('click', () => {
      if (!state.lastCodes.length) return;
      const lines = ['slug,url,claim_code'];
      state.lastCodes.forEach((c) => {
        lines.push([escapeCsvCell(c.slug), escapeCsvCell(cardUrl(c.slug)), escapeCsvCell(c.claimCode)].join(','));
      });
      const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mn-card-codes-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('CSV downloaded.');
    });

    // Print Slips (pure DOM construction — zero innerHTML)
    document.getElementById('print-slips-btn')?.addEventListener('click', () => {
      if (!state.lastCodes.length || !printSheet) return;
      printSheet.textContent = '';

      state.lastCodes.forEach((c) => {
        const slip = document.createElement('article');
        slip.className = 'print-slip';

        const brand = document.createElement('p');
        brand.className = 'print-slip__brand';
        brand.textContent = 'M&N CARD';

        const tag = document.createElement('p');
        tag.className = 'print-slip__tag';
        tag.textContent = 'THE MARK OF CONNECTION';

        const steps = document.createElement('ol');
        steps.className = 'print-slip__steps';
        [
          'Tap your NFC card or scan your QR link.',
          'Enter the one-time Claim Code below.',
          'Set your name, email & password to activate.',
        ].forEach((t) => {
          const li = document.createElement('li');
          li.textContent = t;
          steps.appendChild(li);
        });

        const codeBox = document.createElement('div');
        codeBox.className = 'print-slip__code-box';
        const label = document.createElement('span');
        label.className = 'print-slip__code-label';
        label.textContent = 'ONE-TIME CLAIM CODE';
        const value = document.createElement('span');
        value.className = 'print-slip__code-value';
        value.textContent = c.claimCode;
        codeBox.append(label, value);

        const idLine = document.createElement('p');
        idLine.className = 'print-slip__meta';
        idLine.textContent = `Card ID: ${c.slug}`;

        const urlLine = document.createElement('p');
        urlLine.className = 'print-slip__meta';
        urlLine.textContent = cardUrl(c.slug);

        slip.append(brand, tag, steps, codeBox, idLine, urlLine);
        printSheet.appendChild(slip);
      });

      window.print();
    });

    // Filters, search, sort & pagination
    document.querySelectorAll('[data-status-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-status-filter]').forEach((b) => {
          b.classList.remove('is-active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('is-active');
        btn.setAttribute('aria-selected', 'true');
        state.filter = btn.dataset.statusFilter || 'all';
        state.page = 1;
        loadCards();
      });
    });

    searchInput?.addEventListener('input', () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        state.search = searchInput.value.trim();
        state.page = 1;
        loadCards();
      }, 220);
    });

    sortSelect?.addEventListener('change', () => {
      state.sort = sortSelect.value || 'newest';
      state.page = 1;
      loadCards();
    });

    prevBtn?.addEventListener('click', () => {
      if (state.page > 1) {
        state.page -= 1;
        loadCards();
      }
    });

    nextBtn?.addEventListener('click', () => {
      if (state.page < state.totalPages) {
        state.page += 1;
        loadCards();
      }
    });

    // Escape closes modals / context menu
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeContextMenu();
        if (!confirmModal.hidden) closeConfirmModal();
        else if (!slotModal.hidden) closeSlotModal();
      }
    });

    // Auth Guard
    if (!auth?.isConfigured()) {
      state.configured = false;
      if (setupBanner) setupBanner.hidden = false;
      renderDirectory();
      return;
    }

    const session = await auth.getSession();
    if (!session?.user) {
      window.location.href = 'login.html?next=admin.html';
      return;
    }

    const profile = await auth.getCurrentProfile(true);
    if (!profile || profile.role !== 'admin') {
      window.location.href = profile?.slug
        ? cardRelUrl(profile.slug)
        : 'index.html';
      return;
    }

    state.configured = true;
    await loadCards();
  });
})();
