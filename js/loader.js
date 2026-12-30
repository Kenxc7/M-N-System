(() => {
  'use strict';

  const curtain = document.getElementById('mn-curtain');
  const curtainStatus = document.getElementById('mn-curtain-status-text');
  const topProgress = document.getElementById('mn-top-progress');
  const topBar = topProgress?.querySelector('.mn-top-progress__bar');
  const netPill = document.getElementById('mn-network-pill');
  const netText = document.getElementById('mn-network-text');
  const netRetry = document.getElementById('mn-network-retry');
  const netDismiss = document.getElementById('mn-network-dismiss');

  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bootStartedAt = performance.now();

  let activeTasks = 0;
  let progressValue = 0;
  let trickleTimer = null;
  let hideBarTimer = null;
  let curtainDone = false;
  let holdingForHydration = Boolean(window.__MN_HAS_CARD_SLUG || window.AppAuth?.isConfigured?.());
  let retryHandler = null;
  let failsafeTimer = null;
  const firedEvents = new Set();

  ['mn:profile-type-changed', 'mn:business-rendered'].forEach((evt) => {
    window.addEventListener(evt, () => firedEvents.add(evt));
  });

  // Ensure cached failed 3D loader card images flip cleanly to matte CSS fallback
  curtain?.querySelectorAll('img[data-loader-img]').forEach((img) => {
    const showFb = () => {
      img.hidden = true;
      if (img.nextElementSibling) img.nextElementSibling.hidden = false;
    };
    if (img.complete && img.naturalWidth === 0) showFb();
    img.addEventListener('error', showFb, { once: true });
  });

  if (curtainStatus && window.__MN_HAS_CARD_SLUG) {
    curtainStatus.textContent = 'Unlocking profile...';
  }

  const setBarScale = (val) => {
    progressValue = val;
    if (topBar) topBar.style.transform = `scaleX(${val})`;
  };

  const revealContentAndFadeCurtain = () => {
    if (curtainDone) return;
    curtainDone = true;
    window.clearTimeout(failsafeTimer);
    document.documentElement.classList.remove('mn-hydrating');
    if (!curtain) return;
    curtain.classList.add('is-leaving');
    curtain.style.pointerEvents = 'none';
    const removeDelay = reducedMotion() ? 160 : 400;
    window.setTimeout(() => {
      curtain.hidden = true;
      curtain.remove();
    }, removeDelay);
  };

  const dismissCurtain = () => {
    revealContentAndFadeCurtain();
  };

  const holdForHydration = () => {
    holdingForHydration = true;
  };

  const markHydrated = ({ useMinBeat = false } = {}) => {
    holdingForHydration = false;
    if (curtainDone) return;
    const elapsed = performance.now() - bootStartedAt;
    const minBeat = useMinBeat && !reducedMotion() ? 280 : 0;
    const waitMs = Math.max(0, minBeat - elapsed);
    if (waitMs > 0) {
      window.setTimeout(revealContentAndFadeCurtain, waitMs);
    } else {
      window.requestAnimationFrame(revealContentAndFadeCurtain);
    }
  };

  const start = () => {
    activeTasks += 1;
    if (!topProgress || !topBar) return;
    window.clearTimeout(hideBarTimer);
    if (activeTasks === 1) {
      topProgress.classList.add('is-active');
      setBarScale(0.18);
      window.clearInterval(trickleTimer);
      trickleTimer = window.setInterval(() => {
        if (progressValue < 0.78) {
          setBarScale(Math.min(0.78, progressValue + (0.78 - progressValue) * 0.22));
        }
      }, 160);
    }
  };

  const done = () => {
    activeTasks = Math.max(0, activeTasks - 1);
    if (activeTasks > 0 || !topProgress || !topBar) return;
    window.clearInterval(trickleTimer);
    setBarScale(1);
    hideBarTimer = window.setTimeout(() => {
      topProgress.classList.remove('is-active');
      window.setTimeout(() => {
        if (activeTasks === 0) setBarScale(0);
      }, 220);
    }, 260);
  };

  const trackDelayed = (promise, thresholdMs = 150) => {
    let started = false;
    const timer = window.setTimeout(() => {
      started = true;
      start();
    }, thresholdMs);
    return Promise.resolve(promise).finally(() => {
      window.clearTimeout(timer);
      if (started) done();
    });
  };

  const showSlowBanner = (message, onRetry) => {
    if (!netPill || !netText) return;
    netText.textContent = message || (navigator.onLine ? 'Slow connection' : 'Offline · Showing saved view');
    if (typeof onRetry === 'function') retryHandler = onRetry;
    if (netRetry) netRetry.hidden = typeof retryHandler !== 'function';
    netPill.hidden = false;
  };

  const hideSlowBanner = () => {
    if (netPill) netPill.hidden = true;
  };

  const bindImages = (root = document) => {
    const imgs = root.querySelectorAll(
      '.hero-banner__img, .avatar-frame img, .moment-card__media img, .sheet-photo-frame img'
    );
    imgs.forEach((img) => {
      const box = img.closest('.hero-banner, .avatar-frame, .moment-card__media, .sheet-photo-frame');
      if (img.dataset.mnBound === 'true') return;
      img.dataset.mnBound = 'true';
      img.classList.add('media-blur-up');

      const finish = (ok) => {
        if (box) box.classList.remove('is-loading');
        if (ok) img.classList.add('is-loaded');
      };

      if (img.complete) {
        finish(img.naturalWidth > 0);
        return;
      }

      if (box) box.classList.add('is-loading');
      img.addEventListener('load', () => finish(img.naturalWidth > 0), { once: true });
      img.addEventListener('error', () => finish(false), { once: true });
    });
  };

  netRetry?.addEventListener('click', () => {
    if (typeof retryHandler === 'function') {
      retryHandler();
    }
  });

  netDismiss?.addEventListener('click', hideSlowBanner);

  window.addEventListener('offline', () => {
    showSlowBanner('Offline · Showing saved view', retryHandler);
  });

  window.addEventListener('online', () => {
    hideSlowBanner();
  });

  window.AppLoader = {
    start,
    done,
    trackDelayed,
    bindImages,
    showSlowBanner,
    hideSlowBanner,
    dismissCurtain,
    holdForHydration,
    markHydrated,
  };

  /* Hard 4.5s safety failsafe — never traps visitors even if Supabase hangs */
  failsafeTimer = window.setTimeout(revealContentAndFadeCurtain, 4500);

  const waitForEvent = (eventName, timeoutMs = 450) => {
    if (firedEvents.has(eventName)) return Promise.resolve();
    return new Promise((resolve) => {
      let settled = false;
      const doneWait = () => {
        if (settled) return;
        settled = true;
        window.removeEventListener(eventName, doneWait);
        window.clearTimeout(timer);
        resolve();
      };
      const timer = window.setTimeout(doneWait, timeoutMs);
      window.addEventListener(eventName, doneWait, { once: true });
    });
  };

  const awaitProfileHydration = async () => {
    bindImages(document);
    if (!navigator.onLine) {
      showSlowBanner('Offline · Showing saved view', retryHandler);
    }

    if (!window.AppCard?.ready) {
      markHydrated({ useMinBeat: false });
      return;
    }

    try {
      const ctx = await window.AppCard.ready();
      const useMinBeat = Boolean(ctx?.isSupabaseMode);

      if (ctx?.mode === 'unclaimed' || ctx?.mode === 'suspended' || ctx?.mode === 'not-found' || ctx?.mode === 'error') {
        // Give claim.js one frame to reveal its screen underneath before fading curtain
        window.requestAnimationFrame(() => markHydrated({ useMinBeat: false }));
        return;
      }

      const isBiz =
        ctx?.profile?.profile_type === 'business' ||
        /[?&]type=business(?:&|$)/i.test(window.location.search);

      if (isBiz) {
        await waitForEvent('mn:business-rendered', 700);
      } else {
        await waitForEvent('mn:profile-type-changed', 260);
      }

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          bindImages(document);
          markHydrated({ useMinBeat });
        });
      });
    } catch {
      markHydrated({ useMinBeat: false });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (holdingForHydration) awaitProfileHydration();
      else {
        bindImages(document);
        window.requestAnimationFrame(() => markHydrated({ useMinBeat: false }));
      }
    }, { once: true });
  } else if (holdingForHydration) {
    awaitProfileHydration();
  } else {
    bindImages(document);
    window.requestAnimationFrame(() => markHydrated({ useMinBeat: false }));
  }
})();
