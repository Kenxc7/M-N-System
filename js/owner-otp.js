/**
 * M&N Card — Owner Edit via Default Supabase Magic Link + Optional OTP Fallback (v2.45.1)
 * Works seamlessly across both Personal and Business cards (?u=<slug>) without Custom SMTP.
 * - Captures incoming URL hash (#access_token / #error) before Supabase clears it
 * - Strips auth hash fragments immediately via history.replaceState (keeps ?u=<slug>)
 * - Discreet footer "Owner Edit" pill (public data-mode="view" only)
 * - Floating "Edit Mode Active" + "Lock Card" top pill (live Supabase data-mode="edit" only)
 * - 2-Step #owner-otp-modal: Magic Link primary + collapsed 6-digit OTP fallback
 * - Strict anti-enumeration & textContent-only rendering (zero raw innerHTML)
 */
(() => {
  'use strict';

  // Snapshot hash immediately at evaluation time before Supabase detectSessionInUrl clears it
  const INITIAL_RAW_HASH = window.location.hash || '';
  const HAS_HASH_ERROR = /(?:^|[#&])(?:error|error_code)=/i.test(INITIAL_RAW_HASH);
  const IS_MAGIC_LINK_LANDING =
    /access_token=/i.test(INITIAL_RAW_HASH) &&
    /(?:type=magiclink|type=email|type=otp|refresh_token=)/i.test(INITIAL_RAW_HASH);

  const COOLDOWN_SECONDS = 60;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const $ = (id) => document.getElementById(id);
  const desktopQuery = window.matchMedia('(min-width: 768px)');

  const showToast = (msg) => {
    const el = $('toast');
    if (!el) return;
    window.clearTimeout(window.__profileToastTimer);
    el.textContent = msg;
    el.classList.add('is-visible');
    window.__profileToastTimer = window.setTimeout(() => {
      el.classList.remove('is-visible');
    }, 3200);
  };

  const stripHashFromUrl = () => {
    try {
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch {
      // Ignore History API restriction
    }
  };

  const maskEmailLocal = (email) => {
    const clean = String(email || '').trim().toLowerCase();
    const at = clean.indexOf('@');
    if (at <= 0) return clean;
    const local = clean.slice(0, at);
    const domain = clean.slice(at);
    return `${local[0]}***${domain}`;
  };

  const formatCountdown = (sec) => {
    const s = Math.max(0, Math.ceil(sec));
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${mins}:${String(rem).padStart(2, '0')}`;
  };

  const syncBodyScrollLock = () => {
    const anyMobileSheetOpen = Boolean(
      !desktopQuery.matches &&
      document.querySelector(
        '.add-game-dialog.is-open, .song-search-dialog.is-open, .add-photo-dialog.is-open, .theme-picker-dialog.is-open, .moment-modal.is-open, .profile-modal.is-open, .social-modal.is-open, .personal-share-modal.is-open, .personal-quickpay-modal.is-open, .owner-otp-modal.is-open'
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
    document.dispatchEvent(new CustomEvent('profile:close-personal-modals'));
  };

  const waitForMagicLinkSession = async (auth) => {
    const client = auth.getClient?.();
    if (!client) return null;

    const existing = await auth.getSession(true);
    if (existing?.user?.id) return existing;

    return new Promise((resolve) => {
      let settled = false;
      const done = (sess) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timerId);
        try { sub?.data?.subscription?.unsubscribe?.(); } catch {}
        resolve(sess || null);
      };
      const timerId = window.setTimeout(async () => {
        done(await auth.getSession(true));
      }, 2200);
      const sub = client.auth.onAuthStateChange((event, session) => {
        if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') && session?.user?.id) {
          done(session);
        }
      });
    });
  };

  const init = async () => {
    const auth = window.AppAuth;
    const card = window.AppCard;
    if (!auth || !card) return;

    const triggerBtn = $('owner-edit-trigger-btn');
    const footerSigninWrap = $('mn-footer-signin-wrap');
    const editBar = $('owner-edit-bar');
    const editBarAdminLink = $('owner-edit-admin-link');
    const lockCardBtn = $('owner-lock-card-btn');

    const backdrop = $('owner-otp-backdrop');
    const modal = $('owner-otp-modal');
    const closeBtn = $('close-owner-otp-btn');
    const step1 = $('owner-otp-step-1');
    const step2 = $('owner-otp-step-2');
    const ctxPill = $('owner-otp-card-pill');

    const emailForm = $('owner-otp-email-form');
    const emailInput = $('owner-otp-email-input');
    const step1Error = $('owner-otp-step1-error');
    const sendBtn = $('owner-otp-send-btn');
    const passwordLink = $('owner-otp-password-link');

    const maskedSubtitle = $('owner-otp-masked-email');
    const doneBtn = $('owner-otp-done-btn');
    const fallbackToggle = $('owner-otp-fallback-toggle');
    const fallbackPanel = $('owner-otp-fallback-panel');
    const digitGrid = $('owner-otp-digit-grid');
    const digitInputs = Array.from(digitGrid?.querySelectorAll('.otp-digit') || []);
    const step2Error = $('owner-otp-step2-error');
    const verifyBtn = $('owner-otp-verify-btn');
    const resendBtn = $('owner-otp-resend-btn');
    const changeEmailBtn = $('owner-otp-change-email-btn');

    if (!modal || !backdrop) return;

    // 1. Handle expired/invalid Magic Link error hash immediately
    if (HAS_HASH_ERROR) {
      stripHashFromUrl();
      window.setTimeout(() => {
        showToast('That edit link expired or was already used. Tap Owner Edit to request a new link.');
      }, 650);
    }

    const ctx = await card.ready();
    const isLiveConfigured = Boolean(auth.isConfigured?.() && ctx?.isSupabaseMode && ctx.slug);
    const isActiveOrSuspended = ctx?.mode === 'active' || ctx?.mode === 'suspended';

    const unlockedToastKey = `mn_otp_unlocked_toast_${ctx.slug || 'card'}`;
    const reloadGuardKey = `mn_otp_magic_reloaded_${ctx.slug || 'card'}`;

    // Show one-time unlock toast after single Magic Link reload
    if (isLiveConfigured && ctx.canEdit) {
      try {
        if (window.sessionStorage.getItem(unlockedToastKey) === '1') {
          window.sessionStorage.removeItem(unlockedToastKey);
          window.sessionStorage.removeItem(reloadGuardKey);
          window.setTimeout(() => showToast('Edit mode unlocked!'), 450);
        }
      } catch {
        // Ignore storage restrictions
      }
    }

    // 2. Magic Link landing handler: await session, strip URL tokens, verify canEdit
    if (IS_MAGIC_LINK_LANDING) {
      if (isLiveConfigured) {
        const session = await waitForMagicLinkSession(auth);
        stripHashFromUrl();
        if (session?.user?.id && isActiveOrSuspended) {
          await auth.getCurrentProfile(true);
          const allowed = auth.canEdit(ctx.profile);
          if (allowed) {
            if (!ctx.canEdit) {
              // Storage originally booted in view mode before SIGNED_IN resolved — reload once cleanly
              let alreadyReloaded = false;
              try {
                alreadyReloaded = window.sessionStorage.getItem(reloadGuardKey) === '1';
                if (!alreadyReloaded) {
                  window.sessionStorage.setItem(reloadGuardKey, '1');
                  window.sessionStorage.setItem(unlockedToastKey, '1');
                }
              } catch {
                // Ignore
              }
              if (!alreadyReloaded) {
                window.location.replace(window.location.pathname + window.location.search);
                return;
              }
            }
            document.body.dataset.mode = 'edit';
            window.setTimeout(() => showToast('Edit mode unlocked!'), 450);
          } else {
            document.body.dataset.mode = 'view';
            window.setTimeout(() => {
              showToast('Signed-in email does not have edit access to this card.');
            }, 600);
          }
        }
      } else {
        stripHashFromUrl();
      }
    }

    // Show/hide discreet footer trigger & floating Edit Mode Active bar
    const syncChrome = () => {
      const viewOnly = document.body.dataset.mode === 'view';
      const showTrigger = isLiveConfigured && ctx.mode === 'active' && viewOnly;
      const showEditBar = isLiveConfigured && isActiveOrSuspended && !viewOnly && Boolean(ctx.canEdit);

      if (triggerBtn) triggerBtn.hidden = !showTrigger;
      if (footerSigninWrap && showTrigger) footerSigninWrap.hidden = true;

      if (editBar) editBar.hidden = !showEditBar;
      document.body.classList.toggle('has-owner-edit-bar', showEditBar);
      if (editBarAdminLink) editBarAdminLink.hidden = !(showEditBar && ctx.isAdmin);

      if (ctxPill && ctx.slug) {
        const modeLabel = document.body.dataset.profileType === 'business' || ctx.profile?.profile_type === 'business'
          ? 'Business'
          : 'Personal';
        ctxPill.textContent = `@${ctx.slug} · ${modeLabel}`;
      }

      if (passwordLink && ctx.slug) {
        const relTarget = `index.html?u=${encodeURIComponent(ctx.slug)}`;
        passwordLink.href = `./login.html?next=${encodeURIComponent(relTarget)}`;
      }
    };

    syncChrome();
    window.addEventListener('mn:profile-type-changed', syncChrome);

    // Sign out / Lock Card
    lockCardBtn?.addEventListener('click', async () => {
      lockCardBtn.disabled = true;
      try {
        await auth.signOut();
      } catch {
        // Proceed cleanly
      }
      showToast('Card locked');
      window.setTimeout(() => {
        window.location.replace(window.location.pathname + window.location.search);
      }, 260);
    });

    if (!isLiveConfigured || !isActiveOrSuspended) return;

    let activeEmail = '';
    let isSending = false;
    let isVerifying = false;
    let closeTimer = null;
    let cooldownTimer = null;
    let lastTriggerEl = null;

    const cooldownKey = `mn_otp_cooldown_${ctx.slug}`;

    const getCooldownRemaining = () => {
      try {
        const until = Number(window.sessionStorage.getItem(cooldownKey) || '0');
        if (!Number.isFinite(until)) return 0;
        return Math.max(0, Math.ceil((until - Date.now()) / 1000));
      } catch {
        return 0;
      }
    };

    const startCooldown = (seconds = COOLDOWN_SECONDS) => {
      try {
        window.sessionStorage.setItem(cooldownKey, String(Date.now() + seconds * 1000));
      } catch {
        // Ignore private storage errors
      }
      tickCooldown();
    };

    const tickCooldown = () => {
      window.clearInterval(cooldownTimer);
      const update = () => {
        if (!resendBtn) return;
        const rem = getCooldownRemaining();
        if (rem > 0) {
          resendBtn.disabled = true;
          resendBtn.textContent = `Resend link in ${formatCountdown(rem)}`;
        } else {
          resendBtn.disabled = false;
          resendBtn.textContent = 'Resend link';
          window.clearInterval(cooldownTimer);
          cooldownTimer = null;
        }
      };
      update();
      if (getCooldownRemaining() > 0) {
        cooldownTimer = window.setInterval(update, 500);
      }
    };

    const setFallbackExpanded = (expanded) => {
      if (fallbackToggle) fallbackToggle.setAttribute('aria-expanded', String(expanded));
      if (fallbackPanel) fallbackPanel.hidden = !expanded;
      if (expanded) {
        window.setTimeout(() => digitInputs[0]?.focus({ preventScroll: true }), 40);
      }
    };

    const setStep = (num) => {
      const isStep2 = num === 2;
      if (step1) step1.hidden = isStep2;
      if (step2) step2.hidden = !isStep2;
      if (step1Error) { step1Error.hidden = true; step1Error.textContent = ''; }
      if (step2Error) { step2Error.hidden = true; step2Error.textContent = ''; }
      if (isStep2) {
        if (maskedSubtitle) maskedSubtitle.textContent = `Sent to ${maskEmailLocal(activeEmail)}`;
        setFallbackExpanded(false);
        tickCooldown();
      } else {
        window.setTimeout(() => emailInput?.focus({ preventScroll: true }), 60);
      }
    };

    const clearDigits = () => {
      digitInputs.forEach((inp) => { inp.value = ''; });
    };

    const getOtpCode = () => digitInputs.map((inp) => inp.value.replace(/\D/g, '')).join('');

    const triggerShake = () => {
      if (!digitGrid) return;
      digitGrid.classList.remove('is-shaking');
      void digitGrid.offsetWidth;
      digitGrid.classList.add('is-shaking');
      window.setTimeout(() => digitGrid.classList.remove('is-shaking'), 340);
    };

    const openModal = (triggerEl) => {
      closeOtherOverlays();
      window.clearTimeout(closeTimer);
      lastTriggerEl = triggerEl || document.activeElement;
      syncChrome();

      if (emailInput && activeEmail && !emailInput.value) {
        emailInput.value = activeEmail;
      }
      setStep(1);

      backdrop.hidden = false;
      modal.hidden = false;
      void modal.offsetHeight;
      modal.classList.add('is-open');
      backdrop.classList.add('is-open');
      syncBodyScrollLock();
    };

    const closeModal = (restoreFocus = false) => {
      if (modal.hidden) return;
      modal.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      syncBodyScrollLock();
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(() => {
        if (modal.classList.contains('is-open')) return;
        modal.hidden = true;
        backdrop.hidden = true;
        if (restoreFocus && lastTriggerEl?.isConnected) {
          lastTriggerEl.focus({ preventScroll: true });
        }
      }, 240);
    };

    const requestLink = async (emailVal, { fromResend = false } = {}) => {
      if (isSending) return;
      const errSlot = fromResend ? step2Error : step1Error;
      if (errSlot) { errSlot.hidden = true; errSlot.textContent = ''; }

      const cleanEmail = String(emailVal || '').trim().toLowerCase();
      if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
        if (errSlot) {
          errSlot.textContent = 'Please enter a valid email address.';
          errSlot.hidden = false;
        }
        if (!fromResend) emailInput?.focus();
        return;
      }

      isSending = true;
      if (!fromResend && sendBtn) {
        sendBtn.disabled = true;
        sendBtn.setAttribute('aria-busy', 'true');
        sendBtn.textContent = 'Sending...';
      }
      if (fromResend && resendBtn) {
        resendBtn.disabled = true;
        resendBtn.textContent = 'Sending...';
      }

      try {
        const redirectBase = `${window.location.origin}${window.location.pathname}`;
        const res = await auth.invokeFunction('request-edit-otp', {
          slug: ctx.slug,
          email: cleanEmail,
          redirectBase,
        }, { requireAuth: false });

        if (!res.ok) {
          if (errSlot) {
            errSlot.textContent = res.error || 'Could not send link right now. Please try again.';
            errSlot.hidden = false;
          }
          if (fromResend) tickCooldown();
          return;
        }

        activeEmail = cleanEmail;
        startCooldown(COOLDOWN_SECONDS);
        if (fromResend) {
          clearDigits();
          showToast('If that email matches this card, a new link has been sent.');
        } else {
          clearDigits();
          setStep(2);
        }
      } catch {
        if (errSlot) {
          errSlot.textContent = 'Network error. Please try again.';
          errSlot.hidden = false;
        }
      } finally {
        isSending = false;
        if (sendBtn) {
          sendBtn.disabled = false;
          sendBtn.setAttribute('aria-busy', 'false');
          sendBtn.textContent = 'Send Edit Link';
        }
      }
    };

    const verifyCode = async () => {
      if (isVerifying) return;
      const code = getOtpCode();
      if (step2Error) { step2Error.hidden = true; step2Error.textContent = ''; }

      if (code.length !== 6) {
        if (step2Error) {
          step2Error.textContent = 'Please enter all 6 digits from your email.';
          step2Error.hidden = false;
        }
        const firstEmpty = digitInputs.find((i) => !i.value) || digitInputs[0];
        firstEmpty?.focus();
        return;
      }

      const client = auth.getClient?.();
      if (!client) {
        if (step2Error) {
          step2Error.textContent = 'Authentication client unavailable.';
          step2Error.hidden = false;
        }
        return;
      }

      isVerifying = true;
      if (verifyBtn) {
        verifyBtn.disabled = true;
        verifyBtn.setAttribute('aria-busy', 'true');
        verifyBtn.textContent = 'Verifying...';
      }

      try {
        const { error } = await client.auth.verifyOtp({
          email: activeEmail,
          token: code,
          type: 'email',
        });

        if (error) {
          triggerShake();
          clearDigits();
          digitInputs[0]?.focus();
          if (step2Error) {
            step2Error.textContent = 'Invalid or expired code. Please try again.';
            step2Error.hidden = false;
          }
          return;
        }

        await auth.getCurrentProfile(true);
        const allowed = auth.canEdit(ctx.profile);
        if (!allowed) {
          await auth.signOut();
          triggerShake();
          clearDigits();
          if (step2Error) {
            step2Error.textContent = 'This email does not have edit access to this card.';
            step2Error.hidden = false;
          }
          return;
        }

        try {
          window.sessionStorage.setItem(unlockedToastKey, '1');
        } catch {
          // Ignore
        }
        closeModal(false);
        window.location.replace(window.location.pathname + window.location.search);
      } catch {
        triggerShake();
        if (step2Error) {
          step2Error.textContent = 'Invalid or expired code. Please try again.';
          step2Error.hidden = false;
        }
      } finally {
        isVerifying = false;
        if (verifyBtn) {
          verifyBtn.disabled = false;
          verifyBtn.setAttribute('aria-busy', 'false');
          verifyBtn.textContent = 'Verify & Unlock Edit Mode';
        }
      }
    };

    // Event bindings
    triggerBtn?.addEventListener('click', (e) => openModal(e.currentTarget));
    closeBtn?.addEventListener('click', () => closeModal(true));
    doneBtn?.addEventListener('click', () => closeModal(true));
    backdrop?.addEventListener('click', () => closeModal(true));

    fallbackToggle?.addEventListener('click', () => {
      const nextExpanded = fallbackToggle.getAttribute('aria-expanded') !== 'true';
      setFallbackExpanded(nextExpanded);
    });

    emailForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      requestLink(emailInput?.value || '');
    });

    verifyBtn?.addEventListener('click', verifyCode);

    resendBtn?.addEventListener('click', () => {
      if (getCooldownRemaining() > 0) return;
      requestLink(activeEmail, { fromResend: true });
    });

    changeEmailBtn?.addEventListener('click', () => {
      if (emailInput && activeEmail) emailInput.value = activeEmail;
      setStep(1);
    });

    // 6-Box OTP smart input, navigation, paste & auto-submit
    digitInputs.forEach((input, idx) => {
      input.addEventListener('input', () => {
        const digits = input.value.replace(/\D/g, '');
        if (!digits) {
          input.value = '';
          return;
        }
        if (digits.length > 1) {
          digits.slice(0, 6).split('').forEach((d, offset) => {
            if (digitInputs[idx + offset]) digitInputs[idx + offset].value = d;
          });
          const nextFocus = Math.min(5, idx + digits.length - 1);
          digitInputs[nextFocus]?.focus();
        } else {
          input.value = digits[0];
          if (idx < 5) digitInputs[idx + 1]?.focus();
        }
        if (step2Error) { step2Error.hidden = true; step2Error.textContent = ''; }
        if (getOtpCode().length === 6) verifyCode();
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace') {
          if (!input.value && idx > 0) {
            e.preventDefault();
            digitInputs[idx - 1].value = '';
            digitInputs[idx - 1].focus();
          }
        } else if (e.key === 'ArrowLeft' && idx > 0) {
          e.preventDefault();
          digitInputs[idx - 1].focus();
        } else if (e.key === 'ArrowRight' && idx < 5) {
          e.preventDefault();
          digitInputs[idx + 1].focus();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          verifyCode();
        }
      });

      input.addEventListener('paste', (e) => {
        const raw = (e.clipboardData || window.clipboardData)?.getData('text') || '';
        const digits = raw.replace(/\D/g, '').slice(0, 6);
        if (!digits) return;
        e.preventDefault();
        digits.split('').forEach((d, i) => {
          if (digitInputs[i]) digitInputs[i].value = d;
        });
        const focusIdx = Math.min(5, digits.length - 1);
        digitInputs[focusIdx]?.focus();
        if (digits.length === 6) verifyCode();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) {
        e.preventDefault();
        closeModal(true);
      }
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
