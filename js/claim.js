/**
 * M&N Card — Claim Flow & Card State Controller (index.html)
 * Handles: Screen C/D Claim your card, Card not found, Suspended/Unavailable,
 * Owner utility bar, and subtle footer Sign In link when Supabase is configured.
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

  const formatClaimCodeInput = (raw) => {
    const cleaned = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    if (!cleaned) return '';
    // Keep MN-XXXX-XXXX formatting smoothly
    const body = cleaned.startsWith('MN') ? cleaned.slice(2) : cleaned;
    const trimmed = body.slice(0, 8);
    if (trimmed.length <= 4) {
      return cleaned.startsWith('MN') ? `MN-${trimmed}` : trimmed;
    }
    return `MN-${trimmed.slice(0, 4)}-${trimmed.slice(4)}`;
  };

  document.addEventListener('DOMContentLoaded', async () => {
    const cardApi = window.AppCard;
    const auth = window.AppAuth;
    if (!cardApi) return;

    const ctx = await cardApi.ready();

    const mainEl = document.getElementById('main-content');
    const dockEl = document.getElementById('floating-dock');
    const claimScreen = document.getElementById('mn-claim-screen');
    const statusScreen = document.getElementById('mn-status-screen');
    const statusHeading = document.getElementById('mn-status-heading');
    const statusCopy = document.getElementById('mn-status-copy');
    const ownerBar = document.getElementById('mn-owner-bar');
    const ownerSlugLabel = document.getElementById('mn-owner-slug-label');
    const ownerAdminLink = document.getElementById('mn-owner-admin-link');
    const ownerSignoutBtn = document.getElementById('mn-owner-signout-btn');
    const adminPreviewBar = document.getElementById('mn-admin-preview-bar');
    const footerSigninWrap = document.getElementById('mn-footer-signin-wrap');
    const footerSigninLink = document.getElementById('mn-footer-signin-link');

    const hideMainCard = () => {
      if (mainEl) mainEl.hidden = true;
      if (dockEl) dockEl.hidden = true;
    };

    const showStatus = (title, copy) => {
      hideMainCard();
      if (claimScreen) claimScreen.hidden = true;
      if (statusHeading) statusHeading.textContent = title;
      if (statusCopy) statusCopy.textContent = copy;
      if (statusScreen) statusScreen.hidden = false;
      window.AppLoader?.dismissCurtain?.();
    };

    // Theme Orb on Claim screen
    document.getElementById('claim-theme-btn')?.addEventListener('click', () => {
      const cur = document.documentElement.dataset.theme || 'pastel-aura';
      const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem('profile_theme_v1', JSON.stringify({ themeId: next, updatedAt: new Date().toISOString() }));
      } catch {
        // Ignore
      }
      window.ProfileUI?.showToast?.(`Theme: ${THEME_LABELS[next]}`);
    });

    // Footer Sign In link when Supabase is configured and viewer is signed out
    if (auth?.isConfigured() && footerSigninWrap) {
      const session = await auth.getSession();
      if (!session?.user) {
        footerSigninWrap.hidden = false;
        if (footerSigninLink && ctx.slug) {
          footerSigninLink.href = `login.html?next=${encodeURIComponent(`index.html?u=${ctx.slug}`)}`;
        }
      }
    }

    // Owner utility bar in authenticated Edit Mode
    if (ctx.isSupabaseMode && ctx.canEdit && (ctx.mode === 'active' || ctx.mode === 'suspended')) {
      if (ownerBar) ownerBar.hidden = false;
      if (ownerSlugLabel) ownerSlugLabel.textContent = `Editing ?u=${ctx.slug}`;
      if (ownerAdminLink) ownerAdminLink.hidden = !ctx.isAdmin;
      ownerSignoutBtn?.addEventListener('click', async () => {
        await auth.signOut();
        window.location.href = `index.html?u=${encodeURIComponent(ctx.slug)}`;
      });
    }

    if (ctx.mode === 'local' || ctx.mode === 'active') {
      return;
    }

    if (ctx.mode === 'suspended' && ctx.isAdmin) {
      if (adminPreviewBar) adminPreviewBar.hidden = false;
      return;
    }

    if (ctx.mode === 'suspended') {
      showStatus('This M&N Card is currently unavailable', 'This profile has been paused by the administrator.');
      return;
    }

    if (ctx.mode === 'not-found') {
      showStatus('Card not found', 'We couldn’t find an M&N Card matching this link. Please check the URL or tap your card again.');
      return;
    }

    if (ctx.mode === 'error') {
      showStatus('Connection issue', ctx.errorMessage || 'Unable to load this card right now. Please refresh in a moment.');
      return;
    }

    if (ctx.mode === 'unclaimed') {
      hideMainCard();
      if (statusScreen) statusScreen.hidden = true;
      if (claimScreen) claimScreen.hidden = false;
      window.AppLoader?.dismissCurtain?.();

      const slug = ctx.slug;
      const deskPill = document.getElementById('claim-slug-pill-desktop');
      const mobPill = document.getElementById('claim-slug-pill-mobile');
      const signInLink = document.getElementById('claim-signin-link');
      if (deskPill) deskPill.textContent = `?u=${slug} • Ready to claim`;
      if (mobPill) mobPill.textContent = `${slug} • Ready to claim`;
      if (signInLink) signInLink.href = `login.html?next=${encodeURIComponent(`index.html?u=${slug}`)}`;
      document.title = `Claim ${slug} — M&N Card`;

      const codeInput = document.getElementById('claim-code-input');
      const nameLabel = document.getElementById('claim-name-label');
      const nameInput = document.getElementById('claim-name-input');
      const nameHint = document.getElementById('claim-name-hint');
      const emailInput = document.getElementById('claim-email-input');
      const pwInput = document.getElementById('claim-password-input');
      const pwToggle = document.getElementById('claim-toggle-pw-btn');
      const errEl = document.getElementById('claim-error');
      const submitBtn = document.getElementById('claim-submit-btn');
      const form = document.getElementById('mn-claim-form');

      const modePillDesk = document.getElementById('claim-mode-pill-desktop');
      const modePillText = document.getElementById('claim-mode-pill-text');
      const modeTiles = Array.from(document.querySelectorAll('.mn-mode-tile[data-profile-type]'));

      // Smart default: honor slot's pre-set profile_type if configured in Admin, else personal
      let selectedProfileType = ctx.profile?.profile_type === 'business' ? 'business' : 'personal';

      const applyProfileModeUI = (type, { focusTile = false } = {}) => {
        selectedProfileType = type === 'business' ? 'business' : 'personal';
        const isBiz = selectedProfileType === 'business';

        modeTiles.forEach((tile) => {
          const active = tile.dataset.profileType === selectedProfileType;
          tile.setAttribute('aria-checked', String(active));
          tile.tabIndex = active ? 0 : -1;
          if (active && focusTile) tile.focus();
        });

        if (nameLabel) nameLabel.textContent = isBiz ? 'Business / Brand Name' : 'Display Name';
        if (nameInput) nameInput.placeholder = isBiz ? 'e.g. Kape & Co. Studio' : 'e.g. Maria Santos';
        if (nameHint) {
          nameHint.textContent = isBiz
            ? 'Shown on your Hero Card & Save Contact (.vcf)'
            : 'Updates your Memory Book cover';
        }
        if (modePillDesk) modePillDesk.dataset.modeType = selectedProfileType;
        if (modePillText) {
          modePillText.textContent = isBiz ? 'Business Mode Selected' : 'Personal Mode Selected';
        }
      };

      modeTiles.forEach((tile) => {
        tile.addEventListener('click', () => {
          applyProfileModeUI(tile.dataset.profileType);
        });
        tile.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault();
            applyProfileModeUI('business', { focusTile: true });
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault();
            applyProfileModeUI('personal', { focusTile: true });
          }
        });
      });

      applyProfileModeUI(selectedProfileType);

      codeInput?.addEventListener('input', () => {
        const formatted = formatClaimCodeInput(codeInput.value);
        if (codeInput.value !== formatted) {
          codeInput.value = formatted;
        }
      });

      pwToggle?.addEventListener('click', () => {
        if (!pwInput) return;
        const show = pwInput.type === 'password';
        pwInput.type = show ? 'text' : 'password';
        pwToggle.setAttribute('aria-pressed', String(show));
        pwToggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      });

      const showClaimError = (msg) => {
        if (!errEl) return;
        errEl.textContent = msg || '';
        errEl.hidden = !msg;
      };

      form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        showClaimError('');

        const claimCode = (codeInput?.value || '').trim();
        const displayName = (nameInput?.value || '').trim();
        const email = (emailInput?.value || '').trim().toLowerCase();
        const password = pwInput?.value || '';

        if (!claimCode || claimCode.replace(/[^A-Z0-9]/gi, '').length < 6) {
          showClaimError('Please enter the one-time Claim Code from your card sleeve.');
          codeInput?.focus();
          return;
        }
        if (!displayName) {
          showClaimError(
            selectedProfileType === 'business'
              ? 'Please enter your Business / Brand Name.'
              : 'Please enter your Display Name.'
          );
          nameInput?.focus();
          return;
        }
        if (!email || !email.includes('@')) {
          showClaimError('Please enter a valid email address.');
          emailInput?.focus();
          return;
        }
        if (password.length < 8) {
          showClaimError('Password must be at least 8 characters long.');
          pwInput?.focus();
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.setAttribute('aria-busy', 'true');
          submitBtn.textContent = 'Activating card...';
        }

        try {
          const res = await auth.invokeFunction('claim-card', {
            slug,
            claimCode,
            displayName,
            email,
            password,
            profile_type: selectedProfileType,
          });

          if (!res.ok) {
            showClaimError(res.error || 'Could not claim this card. Please check your code.');
            return;
          }

          // Automatically sign the new owner into their newly activated card
          const client = auth.getClient();
          const { error: signErr } = await client.auth.signInWithPassword({ email, password });
          if (signErr) {
            window.location.href = `login.html?next=${encodeURIComponent(`index.html?u=${slug}`)}`;
            return;
          }

          window.location.href = `index.html?u=${encodeURIComponent(slug)}`;
        } catch {
          showClaimError('Network error. Please try again.');
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.setAttribute('aria-busy', 'false');
            submitBtn.textContent = 'Claim & Activate Card';
          }
        }
      });
    }
  });
})();
