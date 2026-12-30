/**
 * M&N Card — Cinematic 3D Sign-In, Password Reset & NFC Auth Transition (v2.44)
 * Preserves full Supabase Auth flow (signInWithPassword, resetPasswordForEmail,
 * PASSWORD_RECOVERY, session redirect, ?next=/?redirect=) with zero raw innerHTML.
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
  const KEEP_SIGNED_IN_KEY = 'mn_keep_signed_in_v1';

  const isReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let toastTimer = null;
  const showToast = (msg) => {
    const el = document.getElementById('toast');
    if (!el) return;
    window.clearTimeout(toastTimer);
    el.textContent = msg;
    el.classList.add('is-visible');
    toastTimer = window.setTimeout(() => el.classList.remove('is-visible'), 2500);
  };

  const setBannerText = (el, msg) => {
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
  };

  const setButtonBusy = (btn, busy, idleLabel, busyLabel) => {
    if (!btn) return;
    btn.disabled = busy;
    btn.setAttribute('aria-busy', String(busy));
    btn.textContent = busy ? busyLabel : idleLabel;
  };

  const delay = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

  /* 4-Theme Popover Picker (syncs with localStorage profile_theme_v1) */
  const initThemePicker = () => {
    const trigger = document.getElementById('login-theme-btn');
    const menu = document.getElementById('login-theme-menu');
    if (!trigger || !menu) return;

    const syncChecked = () => {
      const cur = document.documentElement.dataset.theme || 'midnight-velvet';
      menu.querySelectorAll('[data-theme-choice]').forEach((opt) => {
        opt.setAttribute('aria-checked', String(opt.dataset.themeChoice === cur));
      });
    };

    const closeMenu = () => {
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
    };

    const openMenu = () => {
      syncChecked();
      menu.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
    };

    syncChecked();

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      if (menu.hidden) openMenu();
      else closeMenu();
    });

    menu.querySelectorAll('[data-theme-choice]').forEach((opt) => {
      opt.addEventListener('click', () => {
        const next = THEMES.includes(opt.dataset.themeChoice)
          ? opt.dataset.themeChoice
          : 'midnight-velvet';
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem('profile_theme_v1', JSON.stringify({
            themeId: next,
            updatedAt: new Date().toISOString(),
          }));
        } catch {
          // Ignore storage restrictions
        }
        syncChecked();
        closeMenu();
        showToast(`Theme: ${THEME_LABELS[next]}`);
      });
    });

    document.addEventListener('click', (e) => {
      if (!menu.hidden && !menu.contains(e.target) && !trigger.contains(e.target)) {
        closeMenu();
      }
    });

    return { isOpen: () => !menu.hidden, close: closeMenu };
  };

  /* Password Show / Hide Eye Toggles */
  const initPasswordToggles = () => {
    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.togglePassword);
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.setAttribute('aria-pressed', String(show));
        btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      });
    });
  };

  /* Matte-Black Fallback Card If Artwork Fails To Load */
  const initCardImageFallbacks = () => {
    const activateFallback = (img) => {
      if (!(img instanceof HTMLImageElement)) return;
      img.hidden = true;
      const fallback = img.parentElement?.querySelector('.mn-phys-fallback');
      if (fallback) fallback.hidden = false;
    };

    document.querySelectorAll('img[data-card-img]').forEach((img) => {
      img.addEventListener('error', () => activateFallback(img));
      if (img.complete && img.naturalWidth === 0) {
        activateFallback(img);
      }
    });
  };

  /* Interactive 3D Physical M&N Card (Flip + Pointer Parallax Tilt) */
  const initPhysicalCard = () => {
    const stage = document.getElementById('login-card-stage');
    const flipper = document.getElementById('login-card-flipper');
    const flipBtn = document.getElementById('login-flip-btn');
    const flipLabel = document.getElementById('login-flip-label');
    if (!stage || !flipper) return;

    let flipped = false;
    const toggleFlip = () => {
      flipped = !flipped;
      flipper.classList.toggle('is-flipped', flipped);
      flipper.setAttribute('aria-pressed', String(flipped));
      flipBtn?.setAttribute('aria-pressed', String(flipped));
      if (flipLabel) {
        flipLabel.textContent = flipped ? 'Show front side' : 'Tap or click card to flip';
      }
    };

    flipper.addEventListener('click', toggleFlip);
    flipper.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleFlip();
      }
    });
    flipBtn?.addEventListener('click', toggleFlip);

    // Desktop fine-pointer parallax tilt & shifting specular glare
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      stage.addEventListener('pointermove', (e) => {
        if (isReducedMotion()) return;
        const rect = stage.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        stage.style.setProperty('--tilt-x', `${(-ny * 10).toFixed(2)}deg`);
        stage.style.setProperty('--tilt-y', `${(nx * 10).toFixed(2)}deg`);
        stage.style.setProperty('--glare-x', `${(50 + nx * 55).toFixed(1)}%`);
        stage.style.setProperty('--glare-y', `${(50 + ny * 55).toFixed(1)}%`);
      });

      stage.addEventListener('pointerleave', () => {
        stage.style.setProperty('--tilt-x', '0deg');
        stage.style.setProperty('--tilt-y', '0deg');
        stage.style.setProperty('--glare-x', '36%');
        stage.style.setProperty('--glare-y', '28%');
      });
    }
  };

  document.addEventListener('DOMContentLoaded', async () => {
    const themeCtrl = initThemePicker();
    initPasswordToggles();
    initCardImageFallbacks();
    initPhysicalCard();

    const auth = window.AppAuth;
    const setupBanner = document.getElementById('login-setup-banner');
    const panelEl = document.getElementById('login-panel');
    const authStage = document.getElementById('login-auth-stage');
    const authStatusText = document.getElementById('auth-status-text');

    const signinView = document.getElementById('login-view-signin');
    const forgotView = document.getElementById('login-view-forgot');
    const recoveryView = document.getElementById('login-view-recovery');

    const loginForm = document.getElementById('login-form');
    const loginEmail = document.getElementById('login-email');
    const loginPassword = document.getElementById('login-password');
    const rememberCheckbox = document.getElementById('login-remember-me');
    const loginError = document.getElementById('login-error');
    const loginSubmit = document.getElementById('login-submit-btn');

    const forgotForm = document.getElementById('forgot-form');
    const forgotEmail = document.getElementById('forgot-email');
    const forgotError = document.getElementById('forgot-error');
    const forgotSuccess = document.getElementById('forgot-success');
    const forgotSubmit = document.getElementById('forgot-submit-btn');

    const recoveryForm = document.getElementById('recovery-form');
    const recoveryPassword = document.getElementById('recovery-password');
    const recoveryConfirm = document.getElementById('recovery-confirm');
    const recoveryError = document.getElementById('recovery-error');
    const recoverySuccess = document.getElementById('recovery-success');
    const recoverySubmit = document.getElementById('recovery-submit-btn');

    // Hydrate Keep me signed in preference cleanly (checked by default)
    if (rememberCheckbox) {
      try {
        const stored = localStorage.getItem(KEEP_SIGNED_IN_KEY);
        if (stored === '0') rememberCheckbox.checked = false;
      } catch {
        // Ignore
      }
      rememberCheckbox.addEventListener('change', () => {
        try {
          localStorage.setItem(KEEP_SIGNED_IN_KEY, rememberCheckbox.checked ? '1' : '0');
        } catch {
          // Ignore
        }
      });
    }

    let currentView = 'signin';
    const showView = (name) => {
      currentView = name;
      if (signinView) signinView.hidden = name !== 'signin';
      if (forgotView) forgotView.hidden = name !== 'forgot';
      if (recoveryView) recoveryView.hidden = name !== 'recovery';
      setBannerText(loginError, '');
      setBannerText(forgotError, '');
      setBannerText(forgotSuccess, '');
      setBannerText(recoveryError, '');
      setBannerText(recoverySuccess, '');
    };

    document.getElementById('goto-forgot-btn')?.addEventListener('click', () => {
      if (forgotEmail && loginEmail?.value) {
        forgotEmail.value = loginEmail.value.trim();
      }
      showView('forgot');
      forgotEmail?.focus();
    });

    document.getElementById('back-to-signin-btn')?.addEventListener('click', () => {
      showView('signin');
      loginEmail?.focus();
    });

    // Escape closes Theme Picker or returns from Forgot Password -> Sign In
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (themeCtrl?.isOpen?.()) {
        themeCtrl.close();
        return;
      }
      if (currentView === 'forgot' && !document.body.classList.contains('is-authenticating')) {
        showView('signin');
        loginEmail?.focus();
      }
    });

    /* Cinematic Auth Stage Helpers */
    const openAuthStage = () => {
      if (!authStage) return;
      if (authStatusText) authStatusText.textContent = 'Authenticating M&N Card...';
      authStage.classList.remove('is-auth-success', 'is-auth-exiting');
      authStage.hidden = false;
      authStage.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-authenticating');
      void authStage.offsetHeight;
      authStage.classList.add('is-visible');
    };

    const failAuthStage = async (errorMsg) => {
      if (authStage && !authStage.hidden) {
        authStage.classList.remove('is-visible', 'is-auth-success');
        if (!isReducedMotion()) await delay(320);
        authStage.hidden = true;
        authStage.setAttribute('aria-hidden', 'true');
      }
      document.body.classList.remove('is-authenticating');
      if (loginEmail) loginEmail.disabled = false;
      if (loginPassword) loginPassword.disabled = false;
      setButtonBusy(loginSubmit, false, 'Sign In', 'Signing in...');
      setBannerText(loginError, errorMsg);
      if (panelEl && !isReducedMotion()) {
        panelEl.classList.remove('is-shaking');
        void panelEl.offsetWidth;
        panelEl.classList.add('is-shaking');
      }
      loginPassword?.focus();
    };

    const succeedAuthStageAndRedirect = async (targetUrl, isAdmin) => {
      if (authStatusText) {
        authStatusText.textContent = isAdmin
          ? 'Welcome back · Opening Admin Console...'
          : 'Welcome back · Opening your M&N Card...';
      }
      authStage?.classList.add('is-auth-success');

      if (!isReducedMotion()) {
        await delay(380);
        authStage?.classList.add('is-auth-exiting');
        await delay(260);
      }

      window.location.replace(targetUrl);
    };

    const params = new URLSearchParams(window.location.search);
    const rawNext = params.get('next') || params.get('redirect') || '';
    const nextParam = auth?.safeNextUrl ? auth.safeNextUrl(rawNext, '') : '';

    const resolveDestination = async () => {
      const profile = await auth.getCurrentProfile(true);
      const isAdmin = profile?.role === 'admin';
      if (nextParam) {
        return { url: nextParam, isAdmin };
      }
      if (isAdmin) {
        return { url: './admin.html', isAdmin: true };
      }
      if (profile?.slug) {
        return { url: window.MNConfigUtils.resolveCardRelativeUrl(profile.slug), isAdmin: false };
      }
      return { url: './index.html', isAdmin: false };
    };

    if (!auth?.isConfigured()) {
      if (setupBanner) setupBanner.hidden = false;
      if (loginSubmit) loginSubmit.disabled = true;
      if (forgotSubmit) forgotSubmit.disabled = true;
      return;
    }

    const client = auth.getClient();

    // Detect recovery mode from URL hash or Supabase auth event
    const hash = window.location.hash || '';
    if (hash.includes('type=recovery')) {
      showView('recovery');
    }

    client.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        showView('recovery');
      }
    });

    // If already signed in (and not resetting password), redirect cleanly
    if (!hash.includes('type=recovery')) {
      const existing = await auth.getSession();
      if (existing?.user) {
        const dest = await resolveDestination();
        window.location.replace(dest.url);
        return;
      }
    }

    // Mode 1: Sign In with 4-stage Cinematic NFC Loading Transition
    loginForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      setBannerText(loginError, '');

      const email = (loginEmail?.value || '').trim().toLowerCase();
      const password = loginPassword?.value || '';

      if (!email || !password) {
        setBannerText(loginError, 'Please enter both your email address and password.');
        (!email ? loginEmail : loginPassword)?.focus();
        return;
      }

      if (loginEmail) loginEmail.disabled = true;
      if (loginPassword) loginPassword.disabled = true;
      setButtonBusy(loginSubmit, true, 'Sign In', 'Signing in...');
      openAuthStage();

      const minBeat = isReducedMotion() ? Promise.resolve() : delay(750);

      try {
        const [authResult] = await Promise.all([
          client.auth.signInWithPassword({ email, password }),
          minBeat,
        ]);

        if (authResult?.error) {
          await failAuthStage(authResult.error.message || 'Invalid email or password.');
          return;
        }

        const dest = await resolveDestination();
        await succeedAuthStageAndRedirect(dest.url, dest.isAdmin);
      } catch {
        await failAuthStage('Unable to sign in right now. Please try again.');
      }
    });

    // Mode 2: Forgot Password
    forgotForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      setBannerText(forgotError, '');
      setBannerText(forgotSuccess, '');

      const email = (forgotEmail?.value || '').trim().toLowerCase();
      if (!email) {
        setBannerText(forgotError, 'Please enter your email address.');
        forgotEmail?.focus();
        return;
      }

      setButtonBusy(forgotSubmit, true, 'Send Reset Link', 'Sending...');
      try {
        const redirectTo = `${window.MNConfigUtils.resolveBaseUrl()}login.html`;
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) {
          setBannerText(forgotError, error.message || 'Could not send reset email.');
          return;
        }
        setBannerText(forgotSuccess, 'Recovery link sent! Check your inbox.');
      } catch {
        setBannerText(forgotError, 'Network error. Please try again.');
      } finally {
        setButtonBusy(forgotSubmit, false, 'Send Reset Link', 'Sending...');
      }
    });

    // Mode 3: Password Recovery
    recoveryForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      setBannerText(recoveryError, '');
      setBannerText(recoverySuccess, '');

      const newPassword = recoveryPassword?.value || '';
      const confirm = recoveryConfirm?.value || '';

      if (newPassword.length < 8) {
        setBannerText(recoveryError, 'Password must be at least 8 characters long.');
        recoveryPassword?.focus();
        return;
      }
      if (newPassword !== confirm) {
        setBannerText(recoveryError, 'Passwords do not match.');
        recoveryConfirm?.focus();
        return;
      }

      setButtonBusy(recoverySubmit, true, 'Update Password', 'Updating...');
      try {
        const { error } = await client.auth.updateUser({ password: newPassword });
        if (error) {
          setBannerText(recoveryError, error.message || 'Could not update password.');
          return;
        }
        setBannerText(recoverySuccess, 'Password updated! Redirecting...');
        const dest = await resolveDestination();
        window.setTimeout(() => {
          window.location.replace(dest.url);
        }, 700);
      } catch {
        setBannerText(recoveryError, 'Network error. Please try again.');
      } finally {
        setButtonBusy(recoverySubmit, false, 'Update Password', 'Updating...');
      }
    });
  });
})();
