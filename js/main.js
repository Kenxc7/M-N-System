(() => {
  'use strict';

  let toastTimerId = null;

  /**
   * Show an accessible status toast notification above the Floating Dock.
   */
  const showToast = (message, durationMs = 2500) => {
    const toastEl = document.getElementById('toast');
    if (!toastEl) return;

    window.clearTimeout(toastTimerId);
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');

    toastTimerId = window.setTimeout(() => {
      toastEl.classList.remove('is-visible');
      toastTimerId = null;
    }, durationMs);
  };

  const fallbackCopyViaTextarea = (text) => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';

    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);

    let succeeded = false;
    try {
      succeeded = document.execCommand('copy');
    } catch {
      succeeded = false;
    }

    document.body.removeChild(textarea);
    return succeeded;
  };

  /**
   * Copy text using Clipboard API with execCommand fallback.
   * Returns true on copy success, false if manual selection is required.
   */
  const copyText = async (text) => {
    if (!text) return false;

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall through to execCommand fallback
      }
    }

    return fallbackCopyViaTextarea(text);
  };

  /**
   * Shared smooth horizontal scroll helper for quick-pick chip strips
   * (#game-modal and #social-modal):
   * - Desktop fine pointer edge-hover auto-scroll (left/right 44px zone)
   * - Vertical wheel -> horizontal scroll translation
   * - Pointer click-and-drag with >= 6px threshold (no accidental chip click)
   * - Dynamic data-scroll-start / data-scroll-end fade state attributes
   */
  const enableHorizontalChipScroll = (stripEl, wrapperEl) => {
    if (!stripEl) return { update: () => {} };
    if (stripEl.dataset.chipScrollBound === 'true') {
      return stripEl.__chipScrollCtrl || { update: () => {} };
    }
    stripEl.dataset.chipScrollBound = 'true';

    const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const EDGE_ZONE_PX = 44;
    const DRAG_THRESHOLD_PX = 6;
    const MAX_SPEED_PX_FRAME = 5;

    let hoverRafId = null;
    let hoverDir = 0;
    let hoverSpeed = 0;
    let isDragging = false;
    let dragPointerId = null;
    let dragStartX = 0;
    let dragStartScrollLeft = 0;
    let suppressClick = false;
    let suppressTimerId = null;

    const updateFades = () => {
      const target = wrapperEl || stripEl;
      const maxScroll = Math.max(0, stripEl.scrollWidth - stripEl.clientWidth);
      if (maxScroll <= 2) {
        target.dataset.scrollStart = 'true';
        target.dataset.scrollEnd = 'true';
        target.dataset.scrollOverflow = 'false';
        return;
      }
      target.dataset.scrollOverflow = 'true';
      target.dataset.scrollStart = stripEl.scrollLeft <= 2 ? 'true' : 'false';
      target.dataset.scrollEnd = stripEl.scrollLeft >= maxScroll - 2 ? 'true' : 'false';
    };

    const stopHoverScroll = () => {
      if (hoverRafId !== null) {
        window.cancelAnimationFrame(hoverRafId);
        hoverRafId = null;
      }
      hoverDir = 0;
      hoverSpeed = 0;
    };

    const stepHoverScroll = () => {
      if (!hoverDir || isDragging) {
        stopHoverScroll();
        return;
      }
      const maxScroll = Math.max(0, stripEl.scrollWidth - stripEl.clientWidth);
      if (maxScroll <= 2) {
        stopHoverScroll();
        return;
      }
      const next = Math.max(0, Math.min(maxScroll, stripEl.scrollLeft + hoverDir * hoverSpeed));
      stripEl.scrollLeft = next;
      updateFades();

      if ((hoverDir < 0 && next <= 0) || (hoverDir > 0 && next >= maxScroll)) {
        stopHoverScroll();
        return;
      }
      hoverRafId = window.requestAnimationFrame(stepHoverScroll);
    };

    stripEl.addEventListener('pointermove', (e) => {
      if (isDragging) {
        const dx = e.clientX - dragStartX;
        if (Math.abs(dx) >= DRAG_THRESHOLD_PX) {
          suppressClick = true;
          stripEl.classList.add('is-dragging');
        }
        stripEl.scrollLeft = dragStartScrollLeft - dx;
        updateFades();
        return;
      }

      if (!finePointerQuery.matches || e.pointerType !== 'mouse') return;
      const maxScroll = Math.max(0, stripEl.scrollWidth - stripEl.clientWidth);
      if (maxScroll <= 2) {
        stopHoverScroll();
        return;
      }

      const rect = stripEl.getBoundingClientRect();
      const x = e.clientX - rect.left;
      if (x < EDGE_ZONE_PX && stripEl.scrollLeft > 1) {
        const intensity = Math.max(0.25, 1 - x / EDGE_ZONE_PX);
        hoverDir = -1;
        hoverSpeed = 2.6 + intensity * (MAX_SPEED_PX_FRAME - 2.6);
        if (hoverRafId === null) hoverRafId = window.requestAnimationFrame(stepHoverScroll);
      } else if (x > rect.width - EDGE_ZONE_PX && stripEl.scrollLeft < maxScroll - 1) {
        const dist = rect.width - x;
        const intensity = Math.max(0.25, 1 - dist / EDGE_ZONE_PX);
        hoverDir = 1;
        hoverSpeed = 2.6 + intensity * (MAX_SPEED_PX_FRAME - 2.6);
        if (hoverRafId === null) hoverRafId = window.requestAnimationFrame(stepHoverScroll);
      } else {
        stopHoverScroll();
      }
    });

    stripEl.addEventListener('pointerleave', () => {
      stopHoverScroll();
    });

    stripEl.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      stopHoverScroll();
      window.clearTimeout(suppressTimerId);
      suppressClick = false;
      isDragging = true;
      dragPointerId = e.pointerId;
      dragStartX = e.clientX;
      dragStartScrollLeft = stripEl.scrollLeft;
    });

    const endDrag = (e) => {
      if (!isDragging || (e && dragPointerId !== null && e.pointerId !== dragPointerId)) return;
      isDragging = false;
      dragPointerId = null;
      stripEl.classList.remove('is-dragging');
      if (suppressClick) {
        suppressTimerId = window.setTimeout(() => {
          suppressClick = false;
        }, 120);
      }
    };

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    stripEl.addEventListener('click', (e) => {
      if (suppressClick) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    stripEl.addEventListener('wheel', (e) => {
      if (stripEl.scrollWidth <= stripEl.clientWidth + 2) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        stripEl.scrollLeft += e.deltaY;
        updateFades();
        e.preventDefault();
      }
    }, { passive: false });

    stripEl.addEventListener('scroll', updateFades, { passive: true });
    window.addEventListener('resize', updateFades);

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(updateFades);
      ro.observe(stripEl);
    }

    const ctrl = { update: updateFades, stop: stopHoverScroll };
    stripEl.__chipScrollCtrl = ctrl;
    window.requestAnimationFrame(updateFades);
    return ctrl;
  };

  window.enableHorizontalChipScroll = enableHorizontalChipScroll;
  window.ProfileUI = {
    showToast,
    copyText,
    enableHorizontalChipScroll,
  };

  document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ======================================================================
       1. Broken Image Fallbacks
       ====================================================================== */
    const initImageFallbacks = () => {
      const mediaContainers = document.querySelectorAll('.has-fallback');

      mediaContainers.forEach((container) => {
        const img = container.querySelector('img');
        if (!img) return;

        const markBroken = () => container.classList.add('is-broken');
        const markLoaded = () => container.classList.remove('is-broken');

        img.addEventListener('error', markBroken);
        img.addEventListener('load', () => {
          if (img.naturalWidth > 0) {
            markLoaded();
          } else {
            markBroken();
          }
        });

        if (img.complete && img.naturalWidth === 0) {
          markBroken();
        }
      });
    };

    /* ======================================================================
       2. Favorite Moments Reaction Pill Bounce Feedback
       ====================================================================== */
    const initMomentReactions = () => {
      const pills = document.querySelectorAll('.reaction-pill');
      pills.forEach((pill) => {
        pill.addEventListener('click', () => {
          const nextPressed = pill.getAttribute('aria-pressed') !== 'true';
          pill.setAttribute('aria-pressed', String(nextPressed));

          if (prefersReducedMotion()) return;
          pill.classList.remove('is-bouncing');
          void pill.offsetWidth;
          pill.classList.add('is-bouncing');
        });

        pill.addEventListener('animationend', () => {
          pill.classList.remove('is-bouncing');
        });
      });
    };

    /* ======================================================================
       3. Database-Ready Hero Banner Upload & Reset (via window.BannerStore)
       ====================================================================== */
    const initHeroBannerControls = async () => {
      const store = window.BannerStore;
      const bannerMedia = document.querySelector('.banner-media');
      const bannerImg = document.getElementById('hero-banner-img');
      const controlsWrap = document.querySelector('[data-role="banner-controls"]');
      const changeBtn = document.getElementById('banner-change-btn');
      const changeLabel = document.getElementById('banner-change-label');
      const adjustBtn = document.getElementById('banner-adjust-btn');
      const resetBtn = document.getElementById('banner-reset-btn');
      const fileInput = document.getElementById('banner-file-input');

      if (!store || !bannerMedia || !bannerImg || !changeBtn || !fileInput) return;

      const BANNER_CROP_OPTIONS = {
        title: 'Adjust Banner',
        mask: 'rect',
        outputMaxWidth: 1200,
        outputQuality: 0.85,
        defaultPresetId: 'full-card',
        aspectPresets: [
          { id: 'full-card', label: 'Full Card 2.4:1', ratio: 2.4 },
          { id: 'banner', label: 'Wide 3.2:1', ratio: 3.2 },
          { id: 'wide', label: '16:9', ratio: 1.77 },
        ],
      };

      const defaultSrc = bannerImg.dataset.defaultSrc || 'assets/images/hero-banner.jpg';
      let currentBannerRecord = null;

      const setBusy = (busy) => {
        changeBtn.disabled = busy;
        changeBtn.setAttribute('aria-busy', String(busy));
        if (adjustBtn) {
          adjustBtn.disabled = busy;
          adjustBtn.setAttribute('aria-busy', String(busy));
        }
        if (resetBtn) {
          resetBtn.disabled = busy;
          resetBtn.setAttribute('aria-busy', String(busy));
        }
        controlsWrap?.classList.toggle('is-busy', busy);
        if (changeLabel) {
          changeLabel.textContent = busy ? 'Saving...' : 'Change Banner';
        }
      };

      const applyBannerRecord = (record) => {
        currentBannerRecord = record || null;
        const isCustom = Boolean(
          record &&
          (record.source === 'local' || record.source === 'remote') &&
          record.url
        );

        if (isCustom) {
          bannerMedia.classList.remove('is-broken');
          bannerImg.alt = 'Custom profile hero banner';
          if (bannerImg.getAttribute('src') !== record.url) {
            bannerImg.src = record.url;
          }
          if (adjustBtn) {
            adjustBtn.hidden = record.source !== 'local';
          }
          if (resetBtn) {
            resetBtn.hidden = false;
          }
        } else {
          bannerImg.alt = 'Profile hero banner';
          if (adjustBtn) {
            adjustBtn.hidden = true;
          }
          if (resetBtn) {
            resetBtn.hidden = true;
          }
          if (bannerImg.getAttribute('src') !== defaultSrc) {
            bannerMedia.classList.remove('is-broken');
            bannerImg.src = defaultSrc;
          }
        }
      };

      const saveCroppedBanner = async (croppedFile) => {
        setBusy(true);
        try {
          const savePromise = store.save(croppedFile);
          const result = await (window.AppLoader
            ? window.AppLoader.trackDelayed(savePromise, 150)
            : savePromise);
          applyBannerRecord(result.record);
          if (result.persisted) {
            showToast('Hero banner updated');
          } else {
            showToast(result.warning || 'Banner preview active for this session', 3200);
          }
        } catch (error) {
          const message = error instanceof Error && error.message
            ? error.message
            : 'Unable to save selected banner image.';
          showToast(message, 3000);
        } finally {
          setBusy(false);
        }
      };

      changeBtn.addEventListener('click', () => {
        if (changeBtn.disabled) return;
        fileInput.click();
      });

      adjustBtn?.addEventListener('click', async () => {
        if (adjustBtn.disabled || !currentBannerRecord?.url) return;
        const cropped = window.ImageCropper
          ? await window.ImageCropper.open(currentBannerRecord.url, BANNER_CROP_OPTIONS)
          : null;
        if (cropped) {
          await saveCroppedBanner(cropped);
        }
      });

      fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        fileInput.value = '';
        if (!file) return;

        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          showToast('Please select a JPG, PNG, or WebP image.', 3000);
          return;
        }

        const readyFile = window.ImageCropper
          ? await window.ImageCropper.open(file, BANNER_CROP_OPTIONS)
          : file;
        if (!readyFile) return;

        await saveCroppedBanner(readyFile);
      });

      resetBtn?.addEventListener('click', async () => {
        if (resetBtn.disabled) return;

        setBusy(true);
        try {
          const record = await store.remove();
          applyBannerRecord(record);
          showToast('Banner reset to default');
          changeBtn.focus();
        } finally {
          setBusy(false);
        }
      });

      const initialRecord = await store.get();
      applyBannerRecord(initialRecord);
    };

    initImageFallbacks();
    initMomentReactions();
    initHeroBannerControls();
  });
})();
