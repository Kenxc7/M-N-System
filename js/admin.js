/**
 * M&N Card — Executive Bento Admin Dashboard (v2.43)
 * Real-data animated inline SVG analytics (Spotlight count-up, Weekly Activity
 * bars, Activation Trend wave, Card Breakdown donut, Recent Activity log),
 * left sidebar + fullscreen mobile drawer, and full Method 2 card lifecycle.
 * Strict textContent / createElement DOM construction (zero raw innerHTML).
 */
(() => {
  'use strict';

  const THEMES = ['midnight-velvet', 'pastel-aura', 'matcha-cream', 'rose-quartz'];
  const THEME_LABELS = {
    'midnight-velvet': 'Midnight Velvet',
    'pastel-aura': 'Pastel Aura',
    'matcha-cream': 'Matcha Cream',
    'rose-quartz': 'Rose Quartz',
  };
  const THEME_SHORT = {
    'midnight-velvet': 'Dark',
    'pastel-aura': 'Pastel',
    'matcha-cream': 'Matcha',
    'rose-quartz': 'Rose',
  };
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const DONUT_RADIUS = 66;
  const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
  const SLOTS_HEIGHT_KEY = 'mn_admin_slots_height_v1';
  const SLOTS_MIN_HEIGHT = 240;
  const SLOTS_EXPANDED_PAGE_SIZE = 25;
  const SLOTS_DEFAULT_PAGE_SIZE = 15;
  const REDUCED_MOTION = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    allItems: [],
    items: [],
    kpis: { total: 0, unclaimed: 0, active: 0, suspended: 0, unclaimedToday: 0, business: 0 },
    filter: 'all',
    search: '',
    sort: 'newest',
    page: 1,
    pageSize: SLOTS_DEFAULT_PAGE_SIZE,
    total: 0,
    totalPages: 1,
    slotsExpanded: false,
    customSlotsHeight: 'auto',
    slotMode: 'single',
    starterCardType: 'personal',
    chartRange: 'week',
    lastCodes: [],
    configured: false,
    pendingConfirm: null,
    supportsProfileType: true,
    activeNav: 'overview',
    countUpRanOnce: false,
  };

  let toastTimer = null;
  let searchTimer = null;
  let barTooltipTimer = null;
  let totalRafId = null;
  let donutRafId = null;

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

  const formatShortDate = (d) => new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(d);

  const deriveInitials = (name) => {
    const cleaned = String(name || '').replace(/[^\p{L}\p{N}\s]+/gu, ' ').trim();
    if (!cleaned) return 'MN';
    const parts = cleaned.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  const cardUrl = (slug) => window.MNConfigUtils?.resolveCardUrl(slug) || `index.html?u=${encodeURIComponent(slug)}`;
  const cardRelUrl = (slug) => window.MNConfigUtils?.resolveCardRelativeUrl(slug) || `index.html?u=${encodeURIComponent(slug)}`;

  const sanitizeAvatarUrl = (raw) => {
    const val = typeof raw === 'string' ? raw.trim() : '';
    if (!val) return '';
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(val) && val.length <= 2_000_000) {
      return val;
    }
    try {
      const parsed = new URL(val);
      const proto = parsed.protocol.toLowerCase();
      if (proto === 'https:' || proto === 'http:') return parsed.href;
      return '';
    } catch {
      return '';
    }
  };

  const renderAdminTopAvatars = (adminProfile) => {
    const safeUrl = sanitizeAvatarUrl(adminProfile?.avatar_url || adminProfile?.avatarUrl);
    const initials = deriveInitials(adminProfile?.display_name || 'M&N Admin');
    document.querySelectorAll('[data-admin-avatar-wrap]').forEach((wrap) => {
      const media = wrap.querySelector('.admin-avatar__media') || wrap;
      media.textContent = '';
      const initEl = document.createElement('span');
      initEl.className = 'admin-avatar__initials';
      initEl.textContent = initials;
      media.appendChild(initEl);

      if (safeUrl) {
        const img = document.createElement('img');
        img.className = 'admin-avatar__img';
        img.src = safeUrl;
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.addEventListener('error', () => {
          img.remove();
        });
        media.appendChild(img);
      }
    });
  };

  const escapeCsvCell = (val) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const animateNumber = (el, targetVal, suffix = '', duration = 650, rafSlot = 'total') => {
    if (!el) return;
    if (rafSlot === 'total' && totalRafId) window.cancelAnimationFrame(totalRafId);
    if (rafSlot === 'donut' && donutRafId) window.cancelAnimationFrame(donutRafId);

    const end = Math.max(0, Number(targetVal) || 0);
    if (REDUCED_MOTION() || end === 0) {
      el.textContent = `${end}${suffix}`;
      return;
    }

    const startTime = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = `${Math.round(end * eased)}${suffix}`;
      if (t < 1) {
        const id = window.requestAnimationFrame(tick);
        if (rafSlot === 'total') totalRafId = id;
        else donutRafId = id;
      } else {
        el.textContent = `${end}${suffix}`;
      }
    };
    const id = window.requestAnimationFrame(tick);
    if (rafSlot === 'total') totalRafId = id;
    else donutRafId = id;
  };

  /* Smooth Catmull-Rom-like cubic Bezier path for inline SVG spline */
  const buildSmoothSplinePath = (pts) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i === 0 ? i : i - 1];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = Math.max(10, Math.min(118, p1.y + (p2.y - p0.y) / 6));
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = Math.max(10, Math.min(118, p2.y - (p3.y - p1.y) / 6));
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  };

  document.addEventListener('DOMContentLoaded', async () => {
    const auth = window.AppAuth;
    const curtainEl = document.getElementById('mn-admin-curtain');
    const curtainStatusEl = document.getElementById('mn-admin-curtain-status');
    const setupBanner = document.getElementById('admin-setup-banner');

    // Unified 3D Card Loading Curtain Lifecycle (v2.45.1)
    const curtainBootAt = performance.now();
    let curtainDismissed = false;
    let curtainFailsafeTimer = null;

    curtainEl?.querySelectorAll('img[data-admin-loader-img]').forEach((img) => {
      const showFb = () => {
        img.hidden = true;
        if (img.nextElementSibling) img.nextElementSibling.hidden = false;
      };
      if (img.complete && img.naturalWidth === 0) showFb();
      img.addEventListener('error', showFb, { once: true });
    });

    const setCurtainStatus = (msg) => {
      if (curtainStatusEl && msg) curtainStatusEl.textContent = msg;
    };

    const cancelCurtainTimers = () => {
      window.clearTimeout(curtainFailsafeTimer);
      if (window.__MN_ADMIN_CURTAIN_TIMER) {
        window.clearTimeout(window.__MN_ADMIN_CURTAIN_TIMER);
        window.__MN_ADMIN_CURTAIN_TIMER = null;
      }
    };

    const dismissAdminCurtain = ({ immediate = false, onReveal = null } = {}) => {
      if (curtainDismissed) return;
      curtainDismissed = true;
      cancelCurtainTimers();

      const performLift = () => {
        document.documentElement.classList.remove('mn-admin-hydrating');
        if (curtainEl) {
          curtainEl.classList.add('is-leaving');
          curtainEl.style.pointerEvents = 'none';
          const hideDelay = REDUCED_MOTION() ? 160 : 400;
          window.setTimeout(() => {
            curtainEl.hidden = true;
          }, hideDelay);
        }
        if (typeof onReveal === 'function') {
          window.requestAnimationFrame(() => onReveal());
        }
      };

      if (immediate || REDUCED_MOTION()) {
        performLift();
        return;
      }

      const elapsed = performance.now() - curtainBootAt;
      const waitMs = Math.max(0, 280 - elapsed);
      if (waitMs > 0) window.setTimeout(performLift, waitMs);
      else performLift();
    };

    curtainFailsafeTimer = window.setTimeout(() => {
      if (!window.__MN_ADMIN_REDIRECTING) {
        dismissAdminCurtain({ immediate: true });
      }
    }, 5000);
    const errorBanner = document.getElementById('admin-error-banner');
    const viewHeading = document.getElementById('admin-view-heading');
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
    const mobileSearchInput = document.getElementById('admin-mobile-search-input');
    const mobileSearchBar = document.getElementById('admin-mobile-search-bar');
    const mobileSearchToggle = document.getElementById('admin-mobile-search-toggle');
    const sortSelect = document.getElementById('admin-sort-select');
    const adminAppShell = document.getElementById('admin-app');
    const tableWrap = document.getElementById('admin-table-wrap');
    const expandSlotsBtn = document.getElementById('admin-expand-slots-btn');
    const expandSlotsLabel = document.getElementById('admin-expand-slots-label');
    const slotsResizeHandle = document.getElementById('admin-slots-resize-handle');
    const contextMenu = document.getElementById('row-action-menu');
    const themeLabelEl = document.getElementById('admin-theme-label');

    // Mobile drawer
    const drawer = document.getElementById('admin-mobile-drawer');
    const menuToggleBtn = document.getElementById('admin-menu-toggle');
    const drawerCloseBtn = document.getElementById('admin-drawer-close');

    // Slot Modal Elements
    const slotBackdrop = document.getElementById('slot-modal-backdrop');
    const slotModal = document.getElementById('slot-modal');
    const slotModalTitle = document.getElementById('slot-modal-title');
    const createSlotForm = document.getElementById('create-slot-form');
    const codesResultView = document.getElementById('codes-result-view');
    const codesResultList = document.getElementById('codes-result-list');
    const modeSingleBtn = document.getElementById('mode-single-btn');
    const modeBatchBtn = document.getElementById('mode-batch-btn');
    const typePersonalBtn = document.getElementById('type-personal-btn');
    const typeBusinessBtn = document.getElementById('type-business-btn');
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

    // Sync Theme Label
    const syncThemeLabel = () => {
      const cur = document.documentElement.dataset.theme || 'midnight-velvet';
      if (themeLabelEl) themeLabelEl.textContent = THEME_SHORT[cur] || 'Dark';
    };
    syncThemeLabel();

    const cycleTheme = () => {
      const cur = document.documentElement.dataset.theme || 'midnight-velvet';
      const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem('profile_theme_v1', JSON.stringify({ themeId: next, updatedAt: new Date().toISOString() }));
      } catch {
        // Ignore
      }
      syncThemeLabel();
      showToast(`Theme: ${THEME_LABELS[next]}`);
    };
    document.getElementById('admin-theme-btn')?.addEventListener('click', cycleTheme);
    document.getElementById('admin-theme-btn-mobile')?.addEventListener('click', cycleTheme);

    const handleSignOut = async () => {
      if (auth?.isConfigured()) {
        await auth.signOut();
      }
      window.location.href = 'login.html';
    };
    document.getElementById('admin-signout-btn')?.addEventListener('click', handleSignOut);
    document.getElementById('admin-signout-btn-mobile')?.addEventListener('click', handleSignOut);

    // Mobile Drawer
    const closeDrawer = () => {
      if (!drawer || drawer.hidden) return;
      drawer.hidden = true;
      document.body.classList.remove('has-drawer-open');
      menuToggleBtn?.setAttribute('aria-expanded', 'false');
    };

    const openDrawer = () => {
      if (!drawer) return;
      drawer.hidden = false;
      document.body.classList.add('has-drawer-open');
      menuToggleBtn?.setAttribute('aria-expanded', 'true');
      drawerCloseBtn?.focus();
    };

    menuToggleBtn?.addEventListener('click', () => {
      if (drawer?.hidden) openDrawer();
      else closeDrawer();
    });
    drawerCloseBtn?.addEventListener('click', closeDrawer);

    // Mobile Search Bar
    mobileSearchToggle?.addEventListener('click', () => {
      if (!mobileSearchBar) return;
      const open = mobileSearchBar.hidden;
      mobileSearchBar.hidden = !open;
      mobileSearchToggle.setAttribute('aria-expanded', String(open));
      if (open) mobileSearchInput?.focus();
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

    const syncFilterButtons = () => {
      document.querySelectorAll('[data-status-filter]').forEach((btn) => {
        const active = btn.dataset.statusFilter === state.filter;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('[data-legend-filter]').forEach((btn) => {
        btn.classList.toggle('is-selected', btn.dataset.legendFilter === state.filter);
      });
    };

    const syncNavActive = (target) => {
      state.activeNav = target;
      document.querySelectorAll('[data-nav-target]').forEach((btn) => {
        const active = btn.dataset.navTarget === target;
        btn.classList.toggle('is-active', active);
        if (btn.classList.contains('admin-nav__item')) {
          if (active) btn.setAttribute('aria-current', 'page');
          else btn.removeAttribute('aria-current');
        }
      });
      if (viewHeading) {
        const titles = {
          overview: 'Overview',
          slots: 'Card Slots',
          unclaimed: 'Unclaimed',
          business: 'Business',
          activity: 'Activity Log',
        };
        viewHeading.textContent = titles[target] || 'Overview';
      }
    };

    const applyFilter = (nextFilter, { scrollToDir = false, navKey = null } = {}) => {
      state.filter = nextFilter;
      state.page = 1;
      syncFilterButtons();
      if (navKey) syncNavActive(navKey);
      renderVisiblePage();
      if (scrollToDir) {
        document.getElementById('admin-directory')?.scrollIntoView({
          behavior: REDUCED_MOTION() ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    };

    // Sidebar + Drawer nav clicks
    document.querySelectorAll('[data-nav-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.navTarget || 'overview';
        closeDrawer();
        if (target === 'overview') {
          syncNavActive('overview');
          applyFilter('all');
          window.scrollTo({ top: 0, behavior: REDUCED_MOTION() ? 'auto' : 'smooth' });
        } else if (target === 'slots') {
          applyFilter('all', { scrollToDir: true, navKey: 'slots' });
        } else if (target === 'unclaimed') {
          applyFilter('unclaimed', { scrollToDir: true, navKey: 'unclaimed' });
        } else if (target === 'business') {
          applyFilter('business', { scrollToDir: true, navKey: 'business' });
        } else if (target === 'activity') {
          syncNavActive('activity');
          const panel = document.getElementById('admin-activity-panel');
          panel?.scrollIntoView({ behavior: REDUCED_MOTION() ? 'auto' : 'smooth', block: 'center' });
          if (panel) {
            panel.classList.add('is-highlighted');
            window.setTimeout(() => panel.classList.remove('is-highlighted'), 1400);
          }
        }
      });
    });

    /* ----------------------------------------------------------------------
       Analytics Rendering (Spotlight, Weekly Activity Bars, Trend Wave,
       Card Breakdown Donut & Recent Activity Log)
       ---------------------------------------------------------------------- */
    const renderBarsChart = () => {
      const grid = document.getElementById('admin-bars-grid');
      const tooltip = document.getElementById('admin-bars-tooltip');
      const emptyEl = document.getElementById('admin-bars-empty');
      if (!grid) return;

      const now = new Date();
      now.setHours(23, 59, 59, 999);
      const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const buckets = [];

      if (state.chartRange === '30d') {
        const spanMs = (30 * 24 * 60 * 60 * 1000) / 7;
        for (let i = 6; i >= 0; i -= 1) {
          const endMs = now.getTime() - i * spanMs;
          const startMs = endMs - spanMs;
          const endDate = new Date(endMs);
          buckets.push({
            label: `${endDate.getMonth() + 1}/${endDate.getDate()}`,
            fullLabel: `Ends ${formatShortDate(endDate)}`,
            startMs,
            endMs,
            count: 0,
          });
        }
      } else {
        for (let i = 6; i >= 0; i -= 1) {
          const d = new Date(now);
          d.setDate(now.getDate() - i);
          const start = new Date(d);
          start.setHours(0, 0, 0, 0);
          const end = new Date(d);
          end.setHours(23, 59, 59, 999);
          buckets.push({
            label: dayLabels[d.getDay()],
            fullLabel: `${dayNames[d.getDay()]} ${formatShortDate(d)}`,
            startMs: start.getTime(),
            endMs: end.getTime(),
            count: 0,
          });
        }
      }

      state.allItems.forEach((item) => {
        const ts = new Date(item.claimedAt || item.createdAt).getTime();
        if (Number.isNaN(ts)) return;
        const hit = buckets.find((b) => ts >= b.startMs && ts <= b.endMs);
        if (hit) hit.count += 1;
      });

      const maxCount = Math.max(0, ...buckets.map((b) => b.count));
      const hasActivity = maxCount > 0;
      const peakIdx = hasActivity ? buckets.findIndex((b) => b.count === maxCount) : -1;

      if (emptyEl) emptyEl.hidden = hasActivity;
      if (tooltip) tooltip.hidden = true;
      grid.textContent = '';

      const showTip = (bucket) => {
        if (!tooltip) return;
        tooltip.textContent = `${bucket.fullLabel} · ${bucket.count} ${bucket.count === 1 ? 'card' : 'cards'}`;
        tooltip.hidden = false;
        window.clearTimeout(barTooltipTimer);
        barTooltipTimer = window.setTimeout(() => { tooltip.hidden = true; }, 2400);
      };

      buckets.forEach((bucket, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'admin-bar-col';
        if (idx === peakIdx) btn.classList.add('is-peak');
        btn.setAttribute('aria-label', `${bucket.fullLabel}: ${bucket.count} cards`);

        const pct = hasActivity ? Math.max(12, Math.round((bucket.count / maxCount) * 86)) : 12;
        btn.style.setProperty('--bar-h', `${pct}%`);
        btn.style.setProperty('--bar-delay', `${idx * 55}ms`);

        const track = document.createElement('span');
        track.className = 'admin-bar-track';

        if (idx === peakIdx) {
          const pill = document.createElement('span');
          pill.className = 'admin-bar-peak-pill';
          pill.textContent = `Peak: ${bucket.count}`;
          track.appendChild(pill);
        }

        const fill = document.createElement('span');
        fill.className = 'admin-bar-fill';
        track.appendChild(fill);

        const lbl = document.createElement('span');
        lbl.className = 'admin-bar-label';
        lbl.textContent = bucket.label;

        btn.append(track, lbl);
        btn.addEventListener('mouseenter', () => showTip(bucket));
        btn.addEventListener('focus', () => showTip(bucket));
        btn.addEventListener('click', () => showTip(bucket));
        grid.appendChild(btn);

        if (REDUCED_MOTION()) {
          btn.classList.add('is-ready');
        } else {
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => btn.classList.add('is-ready'));
          });
        }
      });
    };

    const renderTrendChart = () => {
      const subEl = document.getElementById('admin-trend-subtitle');
      const deltaEl = document.getElementById('admin-trend-delta');
      const lineEl = document.getElementById('admin-trend-line');
      const areaEl = document.getElementById('admin-trend-area');
      const beamEl = document.getElementById('admin-trend-beam');
      const glowEl = document.getElementById('admin-trend-glow');
      const dotEl = document.getElementById('admin-trend-dot');
      const axisEl = document.getElementById('admin-trend-axis');
      if (!lineEl || !areaEl || !axisEl) return;

      if (subEl) subEl.textContent = `${state.kpis.active} Active · ${state.kpis.unclaimed} Unclaimed`;

      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      const createdThisMonth = state.allItems.filter((item) => {
        const ts = new Date(item.claimedAt || item.createdAt).getTime();
        return !Number.isNaN(ts) && ts >= monthStart;
      }).length;
      if (deltaEl) deltaEl.textContent = `+${createdThisMonth} this mo`;

      // Build 6 chronological cumulative points across the last 6 months (or active span)
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const points = [];
      for (let i = 5; i >= 0; i -= 1) {
        const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
        const count = state.allItems.filter((item) => {
          const ts = new Date(item.createdAt || item.claimedAt).getTime();
          return !Number.isNaN(ts) && ts <= end.getTime();
        }).length;
        points.push({ label: monthNames[end.getMonth()], value: count });
      }

      const maxVal = Math.max(1, ...points.map((p) => p.value));
      const allSame = points.every((p) => p.value === points[0].value);
      const w = 320;
      const coords = points.map((p, idx) => {
        const x = (idx / Math.max(1, points.length - 1)) * (w - 20) + 10;
        const norm = allSame ? (0.35 + idx * 0.08) : (p.value / maxVal);
        const y = 112 - norm * 88;
        return { x, y };
      });

      const linePath = buildSmoothSplinePath(coords);
      const last = coords[coords.length - 1];
      const first = coords[0];
      const areaPath = `${linePath} L ${last.x.toFixed(1)} 130 L ${first.x.toFixed(1)} 130 Z`;

      lineEl.classList.remove('is-animated');
      areaEl.classList.remove('is-visible');
      lineEl.setAttribute('d', linePath);
      areaEl.setAttribute('d', areaPath);

      if (beamEl) beamEl.setAttribute('x', String(Math.max(0, last.x - 14)));
      if (glowEl) {
        glowEl.setAttribute('cx', last.x.toFixed(1));
        glowEl.setAttribute('cy', last.y.toFixed(1));
      }
      if (dotEl) {
        dotEl.setAttribute('cx', last.x.toFixed(1));
        dotEl.setAttribute('cy', last.y.toFixed(1));
      }

      axisEl.textContent = '';
      points.forEach((p) => {
        const span = document.createElement('span');
        span.textContent = p.label;
        axisEl.appendChild(span);
      });

      if (REDUCED_MOTION()) {
        lineEl.style.strokeDasharray = '';
        lineEl.style.strokeDashoffset = '';
        areaEl.classList.add('is-visible');
      } else {
        try {
          const len = lineEl.getTotalLength();
          lineEl.style.strokeDasharray = `${len}`;
          lineEl.style.strokeDashoffset = `${len}`;
          void lineEl.getBoundingClientRect();
          lineEl.classList.add('is-animated');
          window.requestAnimationFrame(() => {
            lineEl.style.strokeDashoffset = '0';
            areaEl.classList.add('is-visible');
          });
        } catch {
          areaEl.classList.add('is-visible');
        }
      }
    };

    const renderDonutChart = () => {
      const { total, active, unclaimed, suspended, business } = state.kpis;
      const pct = total > 0 ? Math.round((active / total) * 100) : 0;

      const totalReadout = document.getElementById('donut-total-readout');
      if (totalReadout) totalReadout.textContent = `Total: ${total}`;

      if (!state.countUpRanOnce) {
        animateNumber(document.getElementById('donut-center-pct'), pct, '%', 700, 'donut');
      } else {
        const pctEl = document.getElementById('donut-center-pct');
        if (pctEl) pctEl.textContent = `${pct}%`;
      }

      document.getElementById('legend-active').textContent = String(active);
      document.getElementById('legend-unclaimed').textContent = String(unclaimed);
      document.getElementById('legend-suspended').textContent = String(suspended);
      document.getElementById('legend-business').textContent = String(business);

      const segActive = document.getElementById('donut-seg-active');
      const segUnclaimed = document.getElementById('donut-seg-unclaimed');
      const segSuspended = document.getElementById('donut-seg-suspended');
      const segments = [
        { el: segActive, val: active },
        { el: segUnclaimed, val: unclaimed },
        { el: segSuspended, val: suspended },
      ];

      let offset = 0;
      const gap = total > 0 && segments.filter((s) => s.val > 0).length > 1 ? 6 : 0;
      segments.forEach(({ el, val }) => {
        if (!el) return;
        const frac = total > 0 ? val / total : 0;
        const len = Math.max(0, frac * DONUT_CIRCUMFERENCE - (val > 0 ? gap : 0));
        el.style.strokeDasharray = `${len.toFixed(2)} ${DONUT_CIRCUMFERENCE.toFixed(2)}`;
        const finalOffset = -offset;
        offset += frac * DONUT_CIRCUMFERENCE;

        if (REDUCED_MOTION() || val === 0) {
          el.style.strokeDashoffset = `${finalOffset.toFixed(2)}`;
        } else {
          el.style.strokeDashoffset = `${DONUT_CIRCUMFERENCE.toFixed(2)}`;
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
              el.style.strokeDashoffset = `${finalOffset.toFixed(2)}`;
            });
          });
        }
      });
    };

    const renderActivityFeed = () => {
      const feed = document.getElementById('admin-activity-feed');
      const countEl = document.getElementById('admin-activity-count');
      if (!feed) return;
      feed.textContent = '';

      const events = state.allItems
        .map((item) => {
          const isClaimed = Boolean(item.claimedAt);
          return {
            slug: item.slug,
            status: item.status,
            title: isClaimed
              ? `${item.slug} claimed${item.displayName ? ` by ${item.displayName}` : ''}`
              : `${item.slug} slot created`,
            iso: isClaimed ? item.claimedAt : item.createdAt,
            ms: new Date(isClaimed ? item.claimedAt : item.createdAt).getTime() || 0,
          };
        })
        .sort((a, b) => b.ms - a.ms)
        .slice(0, 6);

      if (countEl) countEl.textContent = `${events.length} ${events.length === 1 ? 'event' : 'events'}`;

      if (events.length === 0) {
        const p = document.createElement('p');
        p.className = 'admin-feed-empty';
        p.textContent = 'No card activity recorded yet.';
        feed.appendChild(p);
        return;
      }

      events.forEach((ev) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'admin-feed-row';

        const dot = document.createElement('span');
        dot.className = `admin-feed-dot is-${ev.status}`;
        dot.setAttribute('aria-hidden', 'true');

        const copy = document.createElement('span');
        copy.className = 'admin-feed-copy';
        const title = document.createElement('span');
        title.className = 'admin-feed-title';
        title.textContent = ev.title;
        const date = document.createElement('span');
        date.className = 'admin-feed-date';
        date.textContent = formatDate(ev.iso);
        copy.append(title, date);

        btn.append(dot, copy);
        btn.addEventListener('click', () => {
          if (searchInput) searchInput.value = ev.slug;
          if (mobileSearchInput) mobileSearchInput.value = ev.slug;
          state.search = ev.slug;
          applyFilter('all', { scrollToDir: true, navKey: 'slots' });
        });
        feed.appendChild(btn);
      });
    };

    const renderKpisAndAnalytics = () => {
      const { total, unclaimed, active, suspended, unclaimedToday, business } = state.kpis;
      if (!state.countUpRanOnce) {
        animateNumber(document.getElementById('kpi-total'), total, '', 650, 'total');
      } else {
        document.getElementById('kpi-total').textContent = String(total);
      }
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
      if (pctBadge) pctBadge.textContent = `${pct}% Active rate`;

      document.getElementById('count-all').textContent = String(total);
      document.getElementById('count-unclaimed').textContent = String(unclaimed);
      document.getElementById('count-active').textContent = String(active);
      document.getElementById('count-suspended').textContent = String(suspended);
      document.getElementById('count-business').textContent = String(business);

      const navAll = document.getElementById('nav-count-all');
      const navUnc = document.getElementById('nav-count-unclaimed');
      const navBiz = document.getElementById('nav-count-business');
      if (navAll) navAll.textContent = String(total);
      if (navUnc) navUnc.textContent = String(unclaimed);
      if (navBiz) navBiz.textContent = String(business);

      renderBarsChart();
      renderTrendChart();
      renderDonutChart();
      renderActivityFeed();
      state.countUpRanOnce = true;
    };

    /* ----------------------------------------------------------------------
       Slot Creation & Confirmation Modals
       ---------------------------------------------------------------------- */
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

    const setStarterCardType = (type) => {
      state.starterCardType = type === 'business' ? 'business' : 'personal';
      const isBiz = state.starterCardType === 'business';
      typePersonalBtn?.classList.toggle('is-active', !isBiz);
      typePersonalBtn?.setAttribute('aria-checked', String(!isBiz));
      typeBusinessBtn?.classList.toggle('is-active', isBiz);
      typeBusinessBtn?.setAttribute('aria-checked', String(isBiz));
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

        row.append(slugEl, codeEl, copyBtn);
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

    /* ----------------------------------------------------------------------
       Direct RLS helper for profile_type & avatar_url (graceful fallback)
       ---------------------------------------------------------------------- */
    const hydrateProfileTypes = async (items) => {
      const client = auth?.getClient?.();
      if (!client || !items.length) {
        return items.map((i) => ({
          ...i,
          profileType: i.profileType || 'personal',
          avatarUrl: i.avatarUrl || i.avatar_url || null,
        }));
      }
      try {
        let rows = null;
        if (state.supportsProfileType) {
          const res = await client.from('profiles').select('id, profile_type, avatar_url');
          if (res.error && /profile_type/i.test(res.error.message || '')) {
            state.supportsProfileType = false;
          } else if (!res.error) {
            rows = res.data || [];
          }
        }
        if (!rows) {
          const fallback = await client.from('profiles').select('id, avatar_url');
          rows = fallback.error ? [] : (fallback.data || []);
        }
        const typeMap = new Map();
        const avatarMap = new Map();
        rows.forEach((r) => {
          if (r.profile_type !== undefined) {
            typeMap.set(r.id, r.profile_type === 'business' ? 'business' : 'personal');
          }
          if (r.avatar_url) avatarMap.set(r.id, r.avatar_url);
        });
        return items.map((i) => ({
          ...i,
          profileType: typeMap.get(i.id) || 'personal',
          avatarUrl: i.avatarUrl || i.avatar_url || avatarMap.get(i.id) || null,
        }));
      } catch {
        return items.map((i) => ({
          ...i,
          profileType: 'personal',
          avatarUrl: i.avatarUrl || i.avatar_url || null,
        }));
      }
    };

    const setCardProfileType = async (item, nextType) => {
      const client = auth?.getClient?.();
      if (!client) {
        showError('Supabase client unavailable.');
        return;
      }
      const { error } = await client
        .from('profiles')
        .update({ profile_type: nextType })
        .eq('id', item.id);
      if (error) {
        showError(error.message || 'Could not switch profile mode. Run migration 002_business_mode.sql first.');
        return;
      }
      showError('');
      showToast(`Switched ${item.slug} to ${nextType === 'business' ? 'Business' : 'Personal'} Mode.`);
      await loadCards();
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

      if (state.supportsProfileType) {
        const isBiz = item.profileType === 'business';
        addMenuItem(
          isBiz ? 'Switch to Personal' : 'Switch to Business',
          () => setCardProfileType(item, isBiz ? 'personal' : 'business'),
        );
      }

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

    const buildStatusPill = (status) => {
      const pill = document.createElement('span');
      pill.className = `admin-status-pill is-${status}`;
      pill.textContent = status === 'active' ? 'Active' : status === 'suspended' ? 'Suspended' : 'Unclaimed';
      return pill;
    };

    const buildTypeChip = (profileType) => {
      const chip = document.createElement('span');
      const isBiz = profileType === 'business';
      chip.className = isBiz ? 'admin-type-chip is-business' : 'admin-type-chip';
      chip.textContent = isBiz ? 'Business' : 'Personal';
      return chip;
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
      const avatarBox = document.createElement('span');
      avatarBox.className = 'admin-owner-avatar';

      const initials = document.createElement('span');
      initials.className = 'admin-owner-initials-text';
      initials.textContent = deriveInitials(item.displayName);
      avatarBox.appendChild(initials);

      const safeAvatar = sanitizeAvatarUrl(item.avatarUrl || item.avatar_url);
      if (safeAvatar) {
        const img = document.createElement('img');
        img.className = 'admin-owner-avatar__img';
        img.src = safeAvatar;
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.addEventListener('error', () => {
          img.remove();
        });
        avatarBox.appendChild(img);
      }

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

      wrap.append(avatarBox, meta);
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

    const getFilteredSortedItems = () => {
      let filtered = [...state.allItems];
      if (state.filter === 'business') {
        filtered = filtered.filter((c) => c.profileType === 'business');
      } else if (state.filter !== 'all') {
        filtered = filtered.filter((c) => c.status === state.filter);
      }

      const q = state.search.trim().toLowerCase();
      if (q) {
        filtered = filtered.filter((c) => {
          const hay = `${c.slug} ${c.displayName || ''} ${c.handle || ''} ${c.ownerEmail || ''} ${c.profileType || ''}`.toLowerCase();
          return hay.includes(q);
        });
      }

      if (state.sort === 'oldest') {
        filtered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      } else if (state.sort === 'slug') {
        filtered.sort((a, b) => a.slug.localeCompare(b.slug));
      } else {
        filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
      return filtered;
    };

    const renderVisiblePage = () => {
      const filtered = getFilteredSortedItems();
      state.total = filtered.length;
      state.totalPages = Math.max(1, Math.ceil(state.total / state.pageSize));
      state.page = Math.min(Math.max(1, state.page), state.totalPages);
      const start = (state.page - 1) * state.pageSize;
      state.items = filtered.slice(start, start + state.pageSize);

      if (tableBody) tableBody.textContent = '';
      if (mobileList) mobileList.textContent = '';

      const isEmpty = state.items.length === 0;
      if (emptyState) emptyState.hidden = !isEmpty;
      if (paginationEl) paginationEl.hidden = isEmpty;

      if (isEmpty) {
        if (emptyTitle) emptyTitle.textContent = state.configured ? 'No matching card slots' : 'Ready when Supabase connects';
        if (emptySub) {
          emptySub.textContent = state.configured
            ? 'Try a different filter or search, or create a new NFC/QR card slot.'
            : 'Update js/config.js with your Supabase URL and anon key to load live inventory.';
        }
        return;
      }

      state.items.forEach((item) => {
        const activityText = item.claimedAt
          ? `Claimed ${formatDate(item.claimedAt)}`
          : `Created ${formatDate(item.createdAt)}`;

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
          slotWrap.append(code, linkIcon, buildTypeChip(item.profileType));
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

        if (mobileList) {
          const card = document.createElement('article');
          card.className = 'admin-mobile-card';

          const top = document.createElement('div');
          top.className = 'admin-mobile-card__top';
          const slotGroup = document.createElement('span');
          slotGroup.className = 'admin-mobile-card__slot-group';
          const code = document.createElement('span');
          code.className = 'admin-slug-code';
          code.textContent = item.slug;
          slotGroup.append(code, buildTypeChip(item.profileType));
          top.append(slotGroup, buildStatusPill(item.status));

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

      const startIdx = start + 1;
      const endIdx = Math.min(state.total, start + state.items.length);
      if (showingText) showingText.textContent = `Showing ${startIdx}–${endIdx} of ${state.total} cards`;
      if (prevBtn) prevBtn.disabled = state.page <= 1;
      if (nextBtn) nextBtn.disabled = state.page >= state.totalPages;
    };

    const loadCards = async ({ deferReveal = false } = {}) => {
      if (!state.configured) {
        renderKpisAndAnalytics();
        renderVisiblePage();
        return false;
      }

      // Single max-page request hydrates real analytics, filters, & pagination cleanly
      let res;
      try {
        res = await auth.invokeFunction('admin-card-actions', {
          action: 'list_cards',
          search: '',
          status: 'all',
          sort: 'newest',
          page: 1,
          pageSize: 100,
        }, { requireAuth: true });
      } catch {
        showError('Unable to reach card directory service right now.');
        return false;
      }

      if (!res?.ok) {
        showError(res?.error || 'Could not load cards.');
        return false;
      }

      showError('');
      const enriched = await hydrateProfileTypes(res.items || []);
      state.allItems = enriched;
      const businessCount = enriched.filter((c) => c.profileType === 'business').length;
      state.kpis = {
        total: res.kpis?.total ?? enriched.length,
        unclaimed: res.kpis?.unclaimed ?? enriched.filter((c) => c.status === 'unclaimed').length,
        active: res.kpis?.active ?? enriched.filter((c) => c.status === 'active').length,
        suspended: res.kpis?.suspended ?? enriched.filter((c) => c.status === 'suspended').length,
        unclaimedToday: res.kpis?.unclaimedToday ?? 0,
        business: businessCount,
      };

      renderVisiblePage();
      if (!deferReveal) {
        renderKpisAndAnalytics();
      }
      return true;
    };

    // Wire Create Slot Controls
    document.getElementById('open-create-slot-btn')?.addEventListener('click', () => openSlotModal('create'));
    document.getElementById('open-create-slot-mobile-btn')?.addEventListener('click', () => openSlotModal('create'));
    document.getElementById('admin-empty-create-btn')?.addEventListener('click', () => openSlotModal('create'));
    document.getElementById('close-slot-modal-btn')?.addEventListener('click', closeSlotModal);
    document.getElementById('codes-done-btn')?.addEventListener('click', closeSlotModal);
    slotBackdrop?.addEventListener('click', closeSlotModal);

    modeSingleBtn?.addEventListener('click', () => setSlotMode('single'));
    modeBatchBtn?.addEventListener('click', () => setSlotMode('batch'));
    typePersonalBtn?.addEventListener('click', () => setStarterCardType('personal'));
    typeBusinessBtn?.addEventListener('click', () => setStarterCardType('business'));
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

      // Apply Business profile_type via admin RLS without touching admin-create-card contract
      const created = res.cards || [];
      if (state.starterCardType === 'business' && state.supportsProfileType && created.length > 0) {
        const client = auth?.getClient?.();
        const createdIds = created.map((c) => c.profileId).filter(Boolean);
        if (client && createdIds.length > 0) {
          try {
            const { error } = await client
              .from('profiles')
              .update({ profile_type: 'business' })
              .in('id', createdIds);
            if (error && /profile_type/i.test(error.message || '')) {
              state.supportsProfileType = false;
            }
          } catch {
            // Leave created slots usable even if 002 migration has not run yet
          }
        }
      }

      if (slugInput) slugInput.value = '';
      setStarterCardType('personal');
      await loadCards();
      renderCodesResult(created);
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

    // Filters, Legend Clicks, Timeframe Toggle, Search, Sort & Pagination
    document.querySelectorAll('[data-status-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.statusFilter || 'all';
        applyFilter(key, {
          navKey: key === 'unclaimed' ? 'unclaimed' : key === 'business' ? 'business' : 'slots',
        });
      });
    });

    document.querySelectorAll('[data-legend-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.legendFilter || 'all';
        applyFilter(key, {
          scrollToDir: true,
          navKey: key === 'unclaimed' ? 'unclaimed' : key === 'business' ? 'business' : 'slots',
        });
      });
    });

    document.querySelectorAll('[data-chart-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.chartRange = btn.dataset.chartRange === '30d' ? '30d' : 'week';
        document.querySelectorAll('[data-chart-range]').forEach((b) => {
          const active = b.dataset.chartRange === state.chartRange;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        renderBarsChart();
      });
    });

    const handleSearchSync = (val, otherEl) => {
      if (otherEl && otherEl.value !== val) otherEl.value = val;
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        state.search = val.trim();
        state.page = 1;
        renderVisiblePage();
      }, 160);
    };
    searchInput?.addEventListener('input', () => handleSearchSync(searchInput.value, mobileSearchInput));
    mobileSearchInput?.addEventListener('input', () => handleSearchSync(mobileSearchInput.value, searchInput));

    sortSelect?.addEventListener('change', () => {
      state.sort = sortSelect.value || 'newest';
      state.page = 1;
      renderVisiblePage();
    });

    // v2.45.2 Full-Width Stretchable Card Slots (Expand toggle + Drag handle)
    const clampSlotsHeight = (px) => {
      const maxH = Math.max(SLOTS_MIN_HEIGHT, Math.round(window.innerHeight * 0.85));
      return Math.max(SLOTS_MIN_HEIGHT, Math.min(maxH, Math.round(px)));
    };

    const readSavedSlotsHeight = () => {
      try {
        const raw = localStorage.getItem(SLOTS_HEIGHT_KEY);
        if (!raw || raw === 'auto') return 'auto';
        const parsed = Number.parseInt(raw, 10);
        return Number.isFinite(parsed) && parsed > 0 ? clampSlotsHeight(parsed) : 'auto';
      } catch {
        return 'auto';
      }
    };

    const saveSlotsHeight = (value) => {
      state.customSlotsHeight = value;
      try {
        localStorage.setItem(SLOTS_HEIGHT_KEY, value === 'auto' ? 'auto' : String(value));
      } catch {
        // Ignore storage quota/privacy errors
      }
    };

    const applyTableWrapHeight = (value) => {
      if (!tableWrap) return;
      if (value === 'auto') {
        tableWrap.style.height = '';
        tableWrap.style.maxHeight = '';
        slotsResizeHandle?.removeAttribute('aria-valuenow');
      } else {
        const clamped = clampSlotsHeight(value);
        tableWrap.style.height = `${clamped}px`;
        tableWrap.style.maxHeight = `${clamped}px`;
        slotsResizeHandle?.setAttribute('aria-valuenow', String(clamped));
      }
    };

    state.customSlotsHeight = readSavedSlotsHeight();
    applyTableWrapHeight(state.customSlotsHeight);

    expandSlotsBtn?.addEventListener('click', () => {
      state.slotsExpanded = !state.slotsExpanded;
      adminAppShell?.classList.toggle('is-slots-expanded', state.slotsExpanded);
      expandSlotsBtn.setAttribute('aria-pressed', String(state.slotsExpanded));
      expandSlotsBtn.setAttribute(
        'aria-label',
        state.slotsExpanded ? 'Collapse Card Slots workspace' : 'Expand Card Slots workspace',
      );
      expandSlotsBtn.title = state.slotsExpanded
        ? 'Restore sidebar & show 15 rows per page'
        : 'Collapse sidebar & show 25 rows per page';
      if (expandSlotsLabel) expandSlotsLabel.textContent = state.slotsExpanded ? 'Collapse' : 'Expand';

      const iconExpand = expandSlotsBtn.querySelector('.is-expand');
      const iconCollapse = expandSlotsBtn.querySelector('.is-collapse');
      if (iconExpand) iconExpand.hidden = state.slotsExpanded;
      if (iconCollapse) iconCollapse.hidden = !state.slotsExpanded;

      state.pageSize = state.slotsExpanded ? SLOTS_EXPANDED_PAGE_SIZE : SLOTS_DEFAULT_PAGE_SIZE;
      state.page = 1;
      if (state.slotsExpanded) {
        applyTableWrapHeight('auto');
      } else {
        applyTableWrapHeight(state.customSlotsHeight);
      }
      renderVisiblePage();
    });

    if (slotsResizeHandle && tableWrap) {
      let dragState = null;

      const finishResize = (pointerId) => {
        if (!dragState) return;
        const finalH = dragState.lastHeight;
        dragState = null;
        document.body.classList.remove('is-resizing-slots');
        if (pointerId !== undefined && slotsResizeHandle.hasPointerCapture?.(pointerId)) {
          try {
            slotsResizeHandle.releasePointerCapture(pointerId);
          } catch {
            // Ignore
          }
        }
        if (finalH !== null) saveSlotsHeight(finalH);
      };

      slotsResizeHandle.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || window.innerWidth < 1024) return;
        e.preventDefault();
        const rect = tableWrap.getBoundingClientRect();
        dragState = {
          startY: e.clientY,
          startHeight: Math.max(SLOTS_MIN_HEIGHT, rect.height),
          lastHeight: null,
        };
        document.body.classList.add('is-resizing-slots');
        try {
          slotsResizeHandle.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      });

      slotsResizeHandle.addEventListener('pointermove', (e) => {
        if (!dragState) return;
        const nextH = clampSlotsHeight(dragState.startHeight + (e.clientY - dragState.startY));
        dragState.lastHeight = nextH;
        applyTableWrapHeight(nextH);
      });

      slotsResizeHandle.addEventListener('pointerup', (e) => finishResize(e.pointerId));
      slotsResizeHandle.addEventListener('pointercancel', (e) => finishResize(e.pointerId));

      slotsResizeHandle.addEventListener('dblclick', () => {
        applyTableWrapHeight('auto');
        saveSlotsHeight('auto');
        showToast('Card Slots height reset.');
      });

      slotsResizeHandle.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const current = tableWrap.getBoundingClientRect().height || SLOTS_MIN_HEIGHT;
          const delta = e.key === 'ArrowDown' ? 24 : -24;
          const nextH = clampSlotsHeight(current + delta);
          applyTableWrapHeight(nextH);
          saveSlotsHeight(nextH);
        } else if (e.key === 'Home' || e.key === 'Enter') {
          e.preventDefault();
          applyTableWrapHeight('auto');
          saveSlotsHeight('auto');
          showToast('Card Slots height reset.');
        }
      });
    }

    prevBtn?.addEventListener('click', () => {
      if (state.page > 1) {
        state.page -= 1;
        renderVisiblePage();
      }
    });

    nextBtn?.addEventListener('click', () => {
      if (state.page < state.totalPages) {
        state.page += 1;
        renderVisiblePage();
      }
    });

    // Escape closes drawer / menus / modals cleanly
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeContextMenu();
        if (drawer && !drawer.hidden) closeDrawer();
        else if (!confirmModal.hidden) closeConfirmModal();
        else if (!slotModal.hidden) closeSlotModal();
      }
    });

    // Auth Guard (curtain stays shielding shell during unauthenticated redirects)
    if (!auth?.isConfigured()) {
      state.configured = false;
      if (setupBanner) setupBanner.hidden = false;
      renderVisiblePage();
      dismissAdminCurtain({
        immediate: true,
        onReveal: () => renderKpisAndAnalytics(),
      });
      return;
    }

    const session = await auth.getSession();
    if (!session?.user) {
      window.__MN_ADMIN_REDIRECTING = true;
      cancelCurtainTimers();
      window.location.href = 'login.html?next=admin.html';
      return;
    }

    const profile = await auth.getCurrentProfile(true);
    if (!profile || profile.role !== 'admin') {
      window.__MN_ADMIN_REDIRECTING = true;
      cancelCurtainTimers();
      window.location.href = profile?.slug
        ? cardRelUrl(profile.slug)
        : 'index.html';
      return;
    }

    renderAdminTopAvatars(profile);
    state.configured = true;
    setCurtainStatus('Syncing card directory...');
    const ok = await loadCards({ deferReveal: true });
    if (ok) {
      dismissAdminCurtain({
        onReveal: () => renderKpisAndAnalytics(),
      });
    } else {
      dismissAdminCurtain({ immediate: true });
    }
  });
})();
