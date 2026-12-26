/**
 * M&N Card — Sign In, Forgot Password & Password Recovery Flow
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

  let toastTimer = null;
  const showToast = (msg) => {
    const el = document.getElementById('toast');
    if (!el) return;
    window.clearTimeout(toastTimer);
    el.textContent = msg;
    el.classList.add('is-visible');
    toastTimer = window.setTimeout(() => el.classList.remove('is-visible'), 2600);
  };

  const setBannerError = (el, msg) => {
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

  const initThemeCycle = () => {
    const btn = document.getElementById('login-theme-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const current = document.documentElement.dataset.theme || 'pastel-aura';
      const idx = THEMES.indexOf(current);
      const next = THEMES[(idx + 1) % THEMES.length];
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem('profile_theme_v1', JSON.stringify({ themeId: next, updatedAt: new Date().toISOString() }));
      } catch {
        // Ignore storage restrictions
      }
      showToast(`Theme: ${THEME_LABELS[next]}`);
    });
  };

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

  document.addEventListener('DOMContentLoaded', async () => {
    initThemeCycle();
    initPasswordToggles();

    const auth = window.AppAuth;
    const setupBanner = document.getElementById('login-setup-banner');
    const signinView = document.getElementById('login-view-signin');
    const forgotView = document.getElementById('login-view-forgot');
    const recoveryView = document.getElementById('login-view-recovery');

    const loginForm = document.getElementById('login-form');
    const loginEmail = document.getElementById('login-email');
    const loginPassword = document.getElementById('login-password');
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

    const showView = (name) => {
      if (signinView) signinView.hidden = name !== 'signin';
      if (forgotView) forgotView.hidden = name !== 'forgot';
      if (recoveryView) recoveryView.hidden = name !== 'recovery';
      setBannerError(loginError, '');
      setBannerError(forgotError, '');
      setBannerError(forgotSuccess, '');
      setBannerError(recoveryError, '');
      setBannerError(recoverySuccess, '');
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

    const params = new URLSearchParams(window.location.search);
    const nextParam = auth?.safeNextUrl(params.get('next'), '') || '';

    const routeAfterLogin = async () => {
      if (nextParam) {
        window.location.href = nextParam;
        return;
      }
      const profile = await auth.getCurrentProfile(true);
      if (profile?.role === 'admin') {
        window.location.href = 'admin.html';
        return;
      }
      if (profile?.slug) {
        window.location.href = window.MNConfigUtils.resolveCardRelativeUrl(profile.slug);
        return;
      }
      window.location.href = 'index.html';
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
        await routeAfterLogin();
        return;
      }
    }

    loginForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      setBannerError(loginError, '');

      const email = (loginEmail?.value || '').trim().toLowerCase();
      const password = loginPassword?.value || '';

      if (!email || !password) {
        setBannerError(loginError, 'Please enter both your email and password.');
        return;
      }

      setButtonBusy(loginSubmit, true, 'Sign In', 'Signing in...');
      try {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) {
          setBannerError(loginError, error.message || 'Invalid email or password.');
          return;
        }
        await routeAfterLogin();
      } catch {
        setBannerError(loginError, 'Unable to sign in right now. Please try again.');
      } finally {
        setButtonBusy(loginSubmit, false, 'Sign In', 'Signing in...');
      }
    });

    forgotForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      setBannerError(forgotError, '');
      setBannerError(forgotSuccess, '');

      const email = (forgotEmail?.value || '').trim().toLowerCase();
      if (!email) {
        setBannerError(forgotError, 'Please enter your email address.');
        return;
      }

      setButtonBusy(forgotSubmit, true, 'Send Reset Link', 'Sending...');
      try {
        const redirectTo = `${window.MNConfigUtils.resolveBaseUrl()}login.html`;
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) {
          setBannerError(forgotError, error.message || 'Could not send reset email.');
          return;
        }
        setBannerError(forgotSuccess, 'Recovery link sent! Check your inbox.');
      } catch {
        setBannerError(forgotError, 'Network error. Please try again.');
      } finally {
        setButtonBusy(forgotSubmit, false, 'Send Reset Link', 'Sending...');
      }
    });

    recoveryForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      setBannerError(recoveryError, '');
      setBannerError(recoverySuccess, '');

      const newPassword = recoveryPassword?.value || '';
      const confirm = recoveryConfirm?.value || '';

      if (newPassword.length < 8) {
        setBannerError(recoveryError, 'Password must be at least 8 characters long.');
        return;
      }
      if (newPassword !== confirm) {
        setBannerError(recoveryError, 'Passwords do not match.');
        return;
      }

      setButtonBusy(recoverySubmit, true, 'Update Password', 'Updating...');
      try {
        const { error } = await client.auth.updateUser({ password: newPassword });
        if (error) {
          setBannerError(recoveryError, error.message || 'Could not update password.');
          return;
        }
        setBannerError(recoverySuccess, 'Password updated! Redirecting to your card...');
        window.setTimeout(() => {
          routeAfterLogin();
        }, 900);
      } catch {
        setBannerError(recoveryError, 'Network error. Please try again.');
      } finally {
        setButtonBusy(recoverySubmit, false, 'Update Password', 'Updating...');
      }
    });
  });
})();
