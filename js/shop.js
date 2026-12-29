/**
 * M&N Card — Standalone 4-Scene Dark-Space Promotional & Order Controller
 * File: js/shop.js (Zero dependencies, strict textContent/value handling)
 */
(() => {
  'use strict';

  const SCENE_SLUGS = ['overview', 'features', 'nfc', 'order'];
  const SCENE_LABELS = ['Overview', 'Features', 'NFC Tap', 'Order'];
  const MESSENGER_BASE = 'https://m.me/61596858306428';
  const WHEEL_COOLDOWN_MS = 700;
  const SWIPE_THRESHOLD_PX = 48;
  const AUTO_TOUR_MS = 6000;
  const NFC_LOOP_MS = 4500;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

  let currentIndex = 0;
  let lastWheelTime = 0;
  let autoTourTimer = null;
  let isAutoTourOn = false;
  let nfcLoopTimer = null;
  let nfcContactTimer = null;
  let toastTimer = null;

  document.addEventListener('DOMContentLoaded', () => {
    const scenes = Array.from(document.querySelectorAll('.shop-scene'));
    const railLinks = Array.from(document.querySelectorAll('.rail-link'));
    const dots = Array.from(document.querySelectorAll('.shop-dot'));
    const orderFab = document.getElementById('order-now-fab');
    const warpRing = document.getElementById('shop-warp-ring');
    const liveRegion = document.getElementById('shop-live-region');

    const menuBtn = document.getElementById('shop-menu-btn');
    const menuPanel = document.getElementById('shop-menu-panel');
    const menuBackdrop = document.getElementById('shop-menu-backdrop');
    const autoTourBtn = document.getElementById('auto-tour-btn');
    const autoTourBadge = document.getElementById('auto-tour-badge');

    const heroTiltStage = document.getElementById('hero-tilt-stage');
    const heroCardTilt = document.getElementById('hero-card-tilt');
    const heroCardSheen = document.getElementById('hero-card-sheen');

    const nfcStage = document.getElementById('nfc-stage');
    const replayTapBtn = document.getElementById('replay-tap-btn');

    const flipTrigger = document.getElementById('flip-card-trigger');
    const flipPill = document.getElementById('flip-card-pill');
    const flipInner = document.getElementById('flip-card-inner');
    const flipLabel = document.getElementById('flip-card-label');

    const orderForm = document.getElementById('order-form');
    const orderName = document.getElementById('order-name');
    const orderNameError = document.getElementById('order-name-error');
    const orderQty = document.getElementById('order-qty');
    const qtyMinusBtn = document.getElementById('qty-minus-btn');
    const qtyPlusBtn = document.getElementById('qty-plus-btn');
    const orderHandle = document.getElementById('order-handle');

    const toastEl = document.getElementById('shop-toast');
    const toastText = document.getElementById('shop-toast-text');

    /* ----------------------------------------------------------------------
       1. Automatic Image Fallback (mn-card-front.jpg / mn-card-back.jpg)
       ---------------------------------------------------------------------- */
    document.querySelectorAll('[data-fallback-container]').forEach((box) => {
      const img = box.querySelector('img');
      if (!img) return;
      const markBroken = () => box.classList.add('is-broken');
      const markOk = () => box.classList.remove('is-broken');
      img.addEventListener('error', markBroken);
      img.addEventListener('load', () => {
        if (img.naturalWidth > 0) markOk();
        else markBroken();
      });
      if (img.complete && img.naturalWidth === 0) markBroken();
    });

    /* ----------------------------------------------------------------------
       2. Lightweight Starfield Canvas (paused hidden / reduced motion)
       ---------------------------------------------------------------------- */
    const initStarfield = () => {
      const canvas = document.getElementById('shop-starfield');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let stars = [];
      let rafId = null;
      let width = 0;
      let height = 0;

      const buildStars = () => {
        const count = window.innerWidth < 768 ? 45 : 90;
        stars = Array.from({ length: count }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.6 + Math.random() * 1.4,
          alpha: 0.25 + Math.random() * 0.65,
          vx: (Math.random() - 0.5) * 0.08,
          vy: -0.05 - Math.random() * 0.14,
        }));
      };

      const resize = () => {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        buildStars();
      };

      const draw = (drift = true) => {
        ctx.clearRect(0, 0, width, height);
        for (const s of stars) {
          if (drift) {
            s.x += s.vx;
            s.y += s.vy;
            if (s.y < -2) { s.y = height + 2; s.x = Math.random() * width; }
            if (s.x < -2) s.x = width + 2;
            if (s.x > width + 2) s.x = -2;
          }
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(245, 238, 255, ${s.alpha})`;
          ctx.fill();
        }
      };

      const tick = () => {
        if (document.hidden || reducedMotionQuery.matches) {
          rafId = null;
          return;
        }
        draw(true);
        rafId = window.requestAnimationFrame(tick);
      };

      resize();
      draw(false);
      if (!reducedMotionQuery.matches) rafId = window.requestAnimationFrame(tick);

      window.addEventListener('resize', () => {
        resize();
        draw(false);
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && !reducedMotionQuery.matches && !rafId) {
          rafId = window.requestAnimationFrame(tick);
        }
      });
      reducedMotionQuery.addEventListener?.('change', () => {
        if (reducedMotionQuery.matches && rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
          draw(false);
        } else if (!reducedMotionQuery.matches && !document.hidden && !rafId) {
          rafId = window.requestAnimationFrame(tick);
        }
      });
    };

    initStarfield();

    /* ----------------------------------------------------------------------
       3. Toast Helper
       ---------------------------------------------------------------------- */
    const showToast = (msg, durationMs = 4200) => {
      if (!toastEl || !toastText) return;
      window.clearTimeout(toastTimer);
      toastText.textContent = msg;
      toastEl.hidden = false;
      toastTimer = window.setTimeout(() => {
        toastEl.hidden = true;
      }, durationMs);
    };

    /* ----------------------------------------------------------------------
       4. Menu Overlay & Auto-Tour Controls
       ---------------------------------------------------------------------- */
    const setMenuOpen = (open) => {
      const next = Boolean(open);
      if (menuBtn) menuBtn.setAttribute('aria-expanded', String(next));
      if (menuPanel) menuPanel.hidden = !next;
      if (menuBackdrop) menuBackdrop.hidden = !next;
    };

    menuBtn?.addEventListener('click', () => {
      const isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
    });
    menuBackdrop?.addEventListener('click', () => setMenuOpen(false));

    const stopAutoTour = () => {
      isAutoTourOn = false;
      window.clearInterval(autoTourTimer);
      autoTourTimer = null;
      if (autoTourBtn) autoTourBtn.setAttribute('aria-pressed', 'false');
      if (autoTourBadge) autoTourBadge.textContent = 'Off';
    };

    const startAutoTour = () => {
      stopAutoTour();
      isAutoTourOn = true;
      if (autoTourBtn) autoTourBtn.setAttribute('aria-pressed', 'true');
      if (autoTourBadge) autoTourBadge.textContent = 'On';
      autoTourTimer = window.setInterval(() => {
        if (currentIndex >= scenes.length - 1) {
          stopAutoTour();
          return;
        }
        goToScene(currentIndex + 1, { fromAutoTour: true });
      }, AUTO_TOUR_MS);
    };

    autoTourBtn?.addEventListener('click', () => {
      if (isAutoTourOn) stopAutoTour();
      else startAutoTour();
    });

    /* ----------------------------------------------------------------------
       5. Scene 3 — Contactless NFC Tap Animation Engine
       ---------------------------------------------------------------------- */
    const stopNfcLoop = () => {
      window.clearInterval(nfcLoopTimer);
      window.clearTimeout(nfcContactTimer);
      nfcLoopTimer = null;
      nfcContactTimer = null;
    };

    const triggerNfcTap = () => {
      if (!nfcStage) return;
      window.clearTimeout(nfcContactTimer);
      nfcStage.classList.remove('is-contact');
      void nfcStage.offsetWidth;
      nfcContactTimer = window.setTimeout(() => {
        nfcStage.classList.add('is-contact');
      }, 220);
    };

    const startNfcLoop = () => {
      stopNfcLoop();
      triggerNfcTap();
      if (!reducedMotionQuery.matches) {
        nfcLoopTimer = window.setInterval(() => {
          if (currentIndex === 2 && !document.hidden) {
            triggerNfcTap();
          }
        }, NFC_LOOP_MS);
      }
    };

    replayTapBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      startNfcLoop();
    });
    nfcStage?.addEventListener('click', () => startNfcLoop());
    nfcStage?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startNfcLoop();
      }
    });

    /* ----------------------------------------------------------------------
       6. Scene Navigation Engine (Wheel, Keyboard, Touch Swipe, Deep-Links)
       ---------------------------------------------------------------------- */
    const pulseWarp = () => {
      if (!warpRing || reducedMotionQuery.matches) return;
      warpRing.classList.remove('is-pulsing');
      void warpRing.offsetWidth;
      warpRing.classList.add('is-pulsing');
    };

    const goToScene = (targetIdx, { updateHash = true, fromAutoTour = false } = {}) => {
      const max = scenes.length - 1;
      let next = targetIdx;
      const wrapped = (currentIndex === max && next === 0) || (currentIndex === 0 && next === max);
      if (next > max) next = 0;
      if (next < 0) next = max;

      if (!fromAutoTour && isAutoTourOn) {
        stopAutoTour();
      }

      if (wrapped) pulseWarp();

      currentIndex = next;
      scenes.forEach((sec, idx) => {
        const active = idx === currentIndex;
        sec.classList.toggle('is-active', active);
        sec.classList.toggle('is-before', idx < currentIndex);
        sec.setAttribute('aria-hidden', String(!active));
      });

      railLinks.forEach((btn, idx) => {
        const active = idx === currentIndex;
        btn.classList.toggle('is-active', active);
        if (active) btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
      });

      dots.forEach((dot, idx) => {
        const active = idx === currentIndex;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', String(active));
      });

      orderFab?.classList.toggle('is-hidden', currentIndex === 3);

      if (liveRegion) {
        liveRegion.textContent = `Scene ${currentIndex + 1} of ${scenes.length}: ${SCENE_LABELS[currentIndex]}`;
      }

      if (currentIndex === 2) startNfcLoop();
      else stopNfcLoop();

      if (currentIndex === 3) stopAutoTour();

      if (updateHash) {
        try {
          window.history.replaceState(null, '', `#${SCENE_SLUGS[currentIndex]}`);
        } catch {
          // Ignore restricted history APIs
        }
      }
    };

    document.querySelectorAll('[data-goto-scene]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number.parseInt(el.dataset.gotoScene || '0', 10);
        setMenuOpen(false);
        goToScene(idx);
      });
    });

    document.getElementById('brand-home-btn')?.addEventListener('click', () => {
      setMenuOpen(false);
      goToScene(0);
    });

    // Throttled mouse wheel navigation
    window.addEventListener('wheel', (e) => {
      if (menuPanel && !menuPanel.hidden) return;
      // Allow internal scrolling inside mobile Scene 4 order panel
      const orderSec = scenes[3];
      if (currentIndex === 3 && orderSec && orderSec.scrollHeight > orderSec.clientHeight + 8) {
        const atTop = orderSec.scrollTop <= 2;
        const atBottom = orderSec.scrollTop + orderSec.clientHeight >= orderSec.scrollHeight - 2;
        if ((e.deltaY > 0 && !atBottom) || (e.deltaY < 0 && !atTop)) {
          return;
        }
      }

      const now = Date.now();
      if (now - lastWheelTime < WHEEL_COOLDOWN_MS) return;
      if (Math.abs(e.deltaY) < 18) return;

      lastWheelTime = now;
      if (e.deltaY > 0) goToScene(currentIndex + 1);
      else goToScene(currentIndex - 1);
    }, { passive: true });

    // Keyboard navigation
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (menuPanel && !menuPanel.hidden) setMenuOpen(false);
        return;
      }
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goToScene(currentIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goToScene(currentIndex - 1);
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        goToScene(Number.parseInt(e.key, 10) - 1);
      }
    });

    // Touch swipe navigation (>= 48px, ignored inside form controls / Scene 4 internal scroll)
    let touchStartY = 0;
    let touchStartX = 0;
    let touchAllowed = false;

    window.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      const target = e.target;
      if (target.closest?.('input, textarea, select, button, a, .shop-menu-panel')) {
        touchAllowed = false;
        return;
      }
      const orderSec = scenes[3];
      if (currentIndex === 3 && orderSec && orderSec.scrollHeight > orderSec.clientHeight + 8) {
        touchAllowed = false;
        return;
      }
      touchAllowed = true;
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
      if (!touchAllowed || !e.changedTouches.length) return;
      touchAllowed = false;
      const dy = touchStartY - e.changedTouches[0].clientY;
      const dx = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(dy) >= SWIPE_THRESHOLD_PX && Math.abs(dy) > Math.abs(dx)) {
        if (dy > 0) goToScene(currentIndex + 1);
        else goToScene(currentIndex - 1);
      }
    }, { passive: true });

    /* ----------------------------------------------------------------------
       7. Scene 1 — Pointer Parallax Tilt (±12deg) & Satin Sheen
       ---------------------------------------------------------------------- */
    if (heroTiltStage && heroCardTilt) {
      heroTiltStage.addEventListener('pointermove', (e) => {
        if (reducedMotionQuery.matches || !finePointerQuery.matches) return;
        const rect = heroTiltStage.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        const rotY = (nx * 24).toFixed(2);
        const rotX = (-ny * 20).toFixed(2);
        heroCardTilt.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
        if (heroCardSheen) {
          heroCardSheen.style.transform = `translate3d(${(nx * 28).toFixed(1)}%, ${(ny * 20).toFixed(1)}%, 0)`;
        }
      });

      heroTiltStage.addEventListener('pointerleave', () => {
        heroCardTilt.style.transform = '';
        if (heroCardSheen) heroCardSheen.style.transform = '';
      });
    }

    /* ----------------------------------------------------------------------
       8. Scene 2 — Tap Feature Tile Tooltip Toggle (Mobile Friendly)
       ---------------------------------------------------------------------- */
    const featureTiles = Array.from(document.querySelectorAll('.feature-tile'));
    featureTiles.forEach((tile) => {
      tile.addEventListener('click', (e) => {
        e.stopPropagation();
        const wasOpen = tile.classList.contains('is-tip-open');
        featureTiles.forEach((t) => t.classList.remove('is-tip-open'));
        if (!wasOpen) tile.classList.add('is-tip-open');
      });
    });
    document.addEventListener('click', () => {
      featureTiles.forEach((t) => t.classList.remove('is-tip-open'));
    });

    /* ----------------------------------------------------------------------
       9. Scene 4 — Interactive 3D Card Flip (Front <-> Back)
       ---------------------------------------------------------------------- */
    let isFlipped = false;
    const toggleFlip = () => {
      isFlipped = !isFlipped;
      flipInner?.classList.toggle('is-flipped', isFlipped);
      flipTrigger?.setAttribute('aria-pressed', String(isFlipped));
      flipPill?.setAttribute('aria-pressed', String(isFlipped));
      if (flipLabel) flipLabel.textContent = isFlipped ? 'Show Front' : 'Flip Card';
    };
    flipTrigger?.addEventListener('click', toggleFlip);
    flipPill?.addEventListener('click', toggleFlip);

    /* ----------------------------------------------------------------------
       10. Scene 4 — Quantity Stepper & Smart Messenger Order Handoff
       ---------------------------------------------------------------------- */
    const clampQty = (raw) => {
      const n = Number.parseInt(String(raw || '1'), 10);
      if (!Number.isFinite(n)) return 1;
      return Math.min(50, Math.max(1, n));
    };

    qtyMinusBtn?.addEventListener('click', () => {
      if (orderQty) orderQty.value = String(clampQty((Number(orderQty.value) || 1) - 1));
    });
    qtyPlusBtn?.addEventListener('click', () => {
      if (orderQty) orderQty.value = String(clampQty((Number(orderQty.value) || 1) + 1));
    });
    orderQty?.addEventListener('blur', () => {
      orderQty.value = String(clampQty(orderQty.value));
    });

    orderName?.addEventListener('input', () => {
      if (orderNameError) {
        orderNameError.hidden = true;
        orderNameError.textContent = '';
      }
    });

    orderForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = (orderName?.value || '').trim().slice(0, 50);
      if (!name) {
        if (orderNameError) {
          orderNameError.textContent = 'Please enter your name before ordering.';
          orderNameError.hidden = false;
        }
        orderName?.focus();
        return;
      }

      const qty = clampQty(orderQty?.value);
      if (orderQty) orderQty.value = String(qty);
      const handleRaw = (orderHandle?.value || '').trim().slice(0, 24);
      const handleLine = handleRaw ? (handleRaw.startsWith('@') ? handleRaw : `@${handleRaw}`) : 'Decide later';

      const message =
        `Hi M&N Card! I'd like to order:\n` +
        `• Name: ${name}\n` +
        `• Quantity: ${qty}x M&N Card (Matte Obsidian NFC + QR)\n` +
        `• Preferred @Handle: ${handleLine}`;

      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(message);
        }
      } catch {
        // Clipboard unavailable — Messenger ?text= still passes message cleanly
      }

      showToast("Order details copied! Paste in Messenger if it doesn't auto-fill.");
      const messengerUrl = `${MESSENGER_BASE}?text=${encodeURIComponent(message)}`;
      window.open(messengerUrl, '_blank', 'noopener,noreferrer');
    });

    /* ----------------------------------------------------------------------
       11. Initialize From URL Hash (#overview | #features | #nfc | #order)
       ---------------------------------------------------------------------- */
    const initialHash = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    const initialIdx = SCENE_SLUGS.indexOf(initialHash);
    goToScene(initialIdx >= 0 ? initialIdx : 0, { updateHash: false });
  });
})();
