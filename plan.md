# Project Implementation Plan — Tambayan ng Social Links (`plan.md` v2.40)

- **Project Name / Theme:** Personal Profile, Social Links Hub & Game IDs Directory (*"Tambayan ng Social Links"*) — **M&N Card**
- **Tech Stack:** Pure Vanilla HTML5, CSS3, ES6+ JavaScript + pinned `@supabase/supabase-js@2` UMD script (single approved external SDK for Auth, Postgres, Storage & Edge Functions; zero React, Tailwind, Vite, or build step)
- **Design Concept:** *"Clean White with Soft Shadows"* modern Bento Grid over a dynamic multi-theme aura (`Pastel Aura`, `Midnight Velvet`, `Matcha Cream`, `Rose Quartz`)
- **Companion Specification:** All CSS custom properties, typography rules, Bento Grid tracks, shadow tokens, and component details defer to [design.md](./design.md)
- **Supabase Rollout Guide:** [supabase/SETUP.md](./supabase/SETUP.md)
- **Primary Hosting Target:** GitHub Pages (100% free static hosting)

---

## v2.45.1 Changelog — Owner Edit via Default Supabase Magic Link (+ Optional 6-Digit OTP Fallback)

- **Zero-SMTP Magic Link Dispatch (`supabase/functions/request-edit-otp/index.ts`):** Upgraded `request-edit-otp` to use `flowType: "implicit"` (no server PKCE verifier needed), validate `redirectBase` strictly against `ALLOWED_ORIGINS` / `SITE_BASE_URL` (constructing `<safeBase>/index.html?u=<slug>` server-side), send `signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo } })` only on owner/admin match, and return the generic `200` message (`"If that email matches this card, we sent an edit link to your inbox."`).
- **Magic Link Landing, Hash Hygiene & Collapsible OTP UI (`index.html`, `css/style.css`, `js/owner-otp.js`):** Step 1 now shows `Send Edit Link`; Step 2 shows `Check Your Email`, client-side masked email, `60s` resend cooldown, `Done / Close`, and a collapsed-by-default `Have a 6-digit code instead?` toggle revealing the 6-box OTP grid. Added boot-time hash snapshotting (`#access_token=` / `#error=`), immediate `history.replaceState` cleanup keeping `?u=<slug>`, expired-link retry toast, one-time clean reload into `data-mode="edit"` when `SIGNED_IN` arrives after initial `storage.js` boot, and `?v=2.45.1` cache-busting.

---

## v2.45 Changelog — Owner Edit via 6-Digit Email OTP (Personal & Business Modes)

- **Anti-Enumeration Edge Function (`supabase/functions/request-edit-otp/index.ts`):** Public CORS-safe Deno function (`--no-verify-jwt`) checking `profiles` ownership (active owner or `role = 'admin'` on active/suspended cards) via constant-time lowercase email comparison, dispatching `signInWithOtp({ email, options: { shouldCreateUser: false } })` only on match, returning `429` calmly on rate-limit, and returning the identical generic `200` response regardless of match. Zero SQL migrations.
- **Discreet Trigger, Floating Edit Bar & 2-Step OTP Modal (`index.html`, `css/style.css`, `js/owner-otp.js`):** Added footer `Owner Edit` padlock pill (public live `data-mode="view"` only), floating `● Edit Mode Active` + `Lock Card` top bar (live `data-mode="edit"` only, hides legacy `#mn-owner-bar` without touching `js/claim.js`), and static `#owner-otp-modal` featuring client-side email masking, 6 auto-advance/paste/arrow-key digit boxes with auto-submit & error shake, `60s` `sessionStorage` resend cooldown, `verifyOtp` + `AppAuth.canEdit()` verification guard, and `Sign in with password instead` fallback to `login.html?next=...`. Documented 3-step rollout in `supabase/SETUP.md`.

---

## v2.44 Changelog — Personal Profile Interactive Suite (`data-profile-type="personal"`)

- **Hero Upgrades (`index.html`, `css/style.css`, `js/personal-extras.js`):** Added floating Live Mood pill (`.personal-mood-pill`), up to 3 Bio Micro-Chips (`.personal-bio-chips`), and single-row Action Bar (`Share / QR`, conditional `Save Contact (.vcf)`, conditional `Quick Pay` with GCash/Maya brand dot) strictly isolated to Personal Mode.
- **Zero-Dependency QR Share & Quick Pay Modals (`js/personal-extras.js`):** Added pure Vanilla JS ISO/IEC 18004 QR Code encoder (Byte mode, ECC-M, Versions 1–8) powering `#personal-share-modal` (`<canvas>` QR, `Copy Profile Link`, Web Share fallback, `600×720` PNG pass export), plus `#personal-quickpay-modal` (GCash/Maya mini e-wallet card, copy raw number, white-padded scanner-safe QR).
- **3-Tab Profile Editor, Visibility & Zero-Migration Storage (`js/storage.js`, `js/profile.js`, `js/floating-dock.js`):** Added `window.PersonalMetaStore` persisting inside `profiles.business_meta.personalMeta` JSONB with scoped `localStorage` fallback (`profile_personal_meta_v1`) and `uploadQuickPayQr(provider, file)` (`640px` crisp PNG). Upgraded `BusinessStore.save` to preserve `personalMeta` untouched. Expanded `#profile-modal` to 3 tabs (`Profile` | `Vibe & Sections` | `Contact & Pay`) with 6 accessible `role="switch"` toggles, Row 2 `.row-2-single` auto-balance, graceful audio pause when `flowNote` hides, and `FloatingDock.syncVisibility()`.

---

## v2.43 Changelog — Executive Business Profile Suite (`data-profile-type="business"`)

- **Dual Logo / Company Hero & Upgraded `.vcf` (`index.html`, `css/style.css`, `js/storage.js`, `js/business.js`):** Added optional `.biz-company-lockup` (`28–32px` transparent-safe white-backed PNG logo badge + Company Name), `roleSubtitle`, and upgraded vCard 3.0 export (`FN`, `ORG`, `TITLE`, single-line `NOTE`, `TEL`, `EMAIL`, `ADR`, `URL`) with CRLF escaping. Zero SQL migrations or Edge Function changes — all new keys persist inside `profiles.business_meta` JSONB.
- **New Executive Bento Cards (Hidden in Public View When Empty):** Added `#business-about` (`ABOUT & COMPANY PROFILE` — Bio, Mission quote box, PDF Brochure upload/external link bar via `BusinessStore.uploadBrochurePdf`), `#business-credentials` (`CREDENTIALS & TRUST` — type-matched `license` / `award` / `education` SVG rows with > 4 auto-collapse), and `#business-reviews` (`CLIENT REVIEWS` — rating pill, external link pill, horizontal scroll-snap testimonial cards + pagination dots).
- **5-Tab `#business-modal`, Media Helpers & Channels (`js/storage.js`, `js/socials.js`, `js/floating-dock.js`):** Added `BusinessStore.uploadCompanyLogo(file)` (256px transparent PNG) and `uploadBrochurePdf(file)` (PDF <= 5 MB with graceful bucket/local fallback), expanded `#business-modal` to 5 horizontally scrollable tabs (`Business Info`, `About & PDF`, `Services`, `Trust & Reviews`, `Payment & QR`), refined `Telegram` (`#26A5E4` white paper-plane badge + `telegram.me` / `telegram.org` detection), and mapped `#business-about`, `#business-credentials`, and `#business-reviews` cleanly in the 5-icon Business dock scroll-spy.

---

## v2.45.2 Changelog — Full-Width Stretchable Card Slots, Relocated Recent Activity & Lower 2-Column Workspace

- **3-Band Desktop Layout (`admin.html`, `css/admin.css`, `js/admin.js`):** Promoted `#admin-directory` (`Card Slots`) to full `100%` width directly beneath Row 1 analytics (removing tight horizontal squeeze so all 5 columns fit cleanly at `>= 1180px` with graceful email ellipsis on `1024px–1179px`), and relocated `Recent Activity` (`#admin-activity-panel`, left, bounded `310px` internal scroll) beside `Card Breakdown` (`.admin-card-donut`, right, side-by-side ring + clickable `2×2` tiles at `>= 1120px`) inside `.admin-lower-grid`. Preserves single-column mobile order (`Analytics -> Card Slots -> Recent Activity -> Card Breakdown`).
- **Stretchable Height & 1-Click Expand Mode:** Added a desktop fine-pointer bottom drag handle (`#admin-slots-resize-handle`, clamped `240px`–`85vh`, sticky `<thead>`, `localStorage` persistence under `mn_admin_slots_height_v1`, double-click / `Home` / `Enter` reset, arrow-key resize) and a desktop `#admin-expand-slots-btn` (`Expand` / `Collapse`) toggle that slims `.admin-sidebar` from `236px` to a `72px` icon-only rail with hover tooltips and temporarily increases `pageSize` from `15` to `25`. Cache-busted `css/admin.css?v=2.45.2` and `js/admin.js?v=2.45.2`.

---

## v2.45.1 Changelog — Unified 3D M&N Card Loading Curtain on Admin Dashboard

- **Zero-Flash Auth Shield & Chart-Synced Reveal (`admin.html`, `css/admin.css`, `js/admin.js`):** Added synchronous `mn-admin-hydrating` class and frame-1 inline `#mn-admin-loader-critical` styles matching `login.html` (`v2.44`) and `index.html` (`v2.45`): two-sided matte-black 3D M&N Card (`mn-card-front.jpg` / `mn-card-back.jpg` + CSS/SVG fallbacks), diagonal specular sheen, 3 staggered concentric NFC ripple rings, dynamic frosted status pill (`Verifying Admin Console...` -> `Syncing card directory...`), `2px` shimmering bar, 4-theme backdrop support, and `?v=2.45.1` cache-busting. Keeps shell shielded during unauthenticated redirects, lifts immediately on directory/network errors or unconfigured Supabase, synchronizes SPECTRA chart entrance animations (count-up, bars, spline, donut) right as the curtain clears (`280ms` minimum beat, skipped under `prefers-reduced-motion: reduce`), and enforces a `5000ms` hard failsafe.

---

## v2.45 Changelog — Admin Real User Profile Avatars & Unified 3D Card Loading Screen

- **Admin Profile Avatars (`supabase/functions/admin-card-actions/index.ts`, `admin.html`, `css/admin.css`, `js/admin.js`):** Added `avatar_url` to `list_cards` (with direct RLS fallback in `js/admin.js` so avatars render immediately even prior to Edge Function redeploy), validated avatar URLs strictly (`https:`, `http:`, safe `data:image/`), rendered crisp `object-fit: cover` circular avatars across desktop rows, mobile stacked cards, and top-right Admin avatars (keeping the emerald online dot unclipped), with instant `onerror` fallback to initials. Zero SQL migrations.
- **Hydration-Gated 3D M&N Card Loader (`index.html`, `js/loader.js`):** Added synchronous `mn-hydrating` shield in `<head>` (preventing default `M&N Card` / `@mncard` / `128 Visits` / `Flow's note` placeholder flashes), replaced the text-only aura curtain with the unified `login.html` matte-black two-sided 3D M&N Card (`mn-card-front.jpg` / `mn-card-back.jpg` + CSS/SVG fallbacks), 3 staggered NFC ripple rings, frosted status pill (`Unlocking profile...` for `?u=` links), and `2px` shimmering progress bar, wired via `AppLoader.holdForHydration()` / `AppLoader.markHydrated()` to wait for `AppCard.ready()` + `mn:business-rendered` / `mn:profile-type-changed` (with `280ms` Supabase beat, reduced-motion static mode, and `4500ms` hard failsafe).

---

## v2.44.2 Changelog — Starfield Layering Hotfix & Cosmic Orbit Stage Port (`login.html`)

- **Fixed Starfield Layering & Scene 1 Orbit Accents (`login.html`, `css/login.css`, `js/login.js`):** Moved `#login-starfield` to the direct first child of `<body>` with `position: fixed !important; inset: 0; width: 100vw; height: 100dvh; z-index: 0; pointer-events: none;` (plus inline style safety and `?v=2.44.2` cache-busting query strings so stale cached CSS can never let the canvas consume document flow height), placed the cosmic obsidian-indigo base gradient on `html, body`, and made `.login-header` / `.login-workspace` / `.login-card-stage` / `.login-panel-wrap` transparent above the stars. Ported `shop.html` Scene 1 staging around the 3D M&N Card: cosmic violet-indigo nebula glow, circular orbital ring (`.login-orbit-ring`), 4 glossy metallic pearl spheres (`.login-orb--tl/tr/bl/br`), and a translucent 6-face CSS 3D frosted-glass cube (`.login-glass-cube`), all strictly `pointer-events: none` with mobile scaling (`0px` overflow at `360px`) and full `prefers-reduced-motion: reduce` safety.

---

## v2.44.1 Changelog — Cosmic Starfield Background & Theme Switcher Removal on Sign-In

- **Continuous `shop.html` Space Backdrop (`login.html`, `css/login.css`, `js/login.js`):** Replaced the multi-theme backdrop and Theme Orb / 4-theme popover on `login.html` with the locked `#07070D -> #120E1E` cosmic gradient, subtle ambient glow, and lightweight drifting HTML5 `<canvas id="login-starfield">` (`90` stars desktop / `45` mobile, DPR capped at `2`, pauses when `document.hidden`, static under `prefers-reduced-motion: reduce`). Removed the `<head>` `profile_theme_v1` reader and light-theme CSS overrides so Sign-In stays locked dark without mutating `localStorage`, leaving 4-theme support intact on `index.html` and `admin.html`. Top-right header now displays only `Back to Shop`.

---

## v2.44 Changelog — Cinematic 3D M&N Card Sign-In Page & NFC Loading Transition

- **Standalone Auth Showcase (`login.html`, `css/login.css`, `js/login.js`):** Rebuilt Sign-In as a balanced desktop split-stage (`>= 960px`) / compact mobile stack (`< 960px`) with zero dependencies and zero `css/style.css` warm-accent leakage. Features an interactive two-sided CSS 3D matte-black M&N Card (`mn-card-front.jpg` / `mn-card-back.jpg` with CSS/SVG fallback, gentle levitation float, desktop pointer tilt + glare shift, and click/tap/keyboard `180deg` flip), frosted liquid-glass Sign-In panel (password eye toggle, `Keep me signed in` checkbox, inline `Forgot password?` & recovery views, 4-theme popover synced to `profile_theme_v1` defaulting to `Midnight Velvet`), and a 4-stage cinematic authentication loading overlay (form dissolve + faint wireframe dashboard silhouette, centered 3D orbital card spin, 3 staggered NFC ripple rings, shimmering progress bar, `Authenticating M&N Card...` status -> emerald success burst -> `window.location.replace(...)`, with clean shake/error recovery on failure and full `prefers-reduced-motion: reduce` safety). Preserves 100% of existing Supabase Auth calls, `?next=` / `?redirect=` handling, and setup notice banner.

---

## v2.43 Changelog — Executive Bento Admin Dashboard Redesign

- **Bento SaaS Shell & Live Inline SVG Analytics (`admin.html`, `css/admin.css`, `js/admin.js`):** Replaced the top-bar-only Admin page with a sticky left navigation sidebar (`Overview`, `Card Slots`, `Unclaimed`, `Business`, `Activity Log`, Theme Orb, `Sign Out`) and frosted fullscreen mobile drawer (`< 1024px`). Added the 3-column animated Row 1 strip (`TOTAL CARDS` lavender spotlight card with floating matte M&N NFC card & `rAF` count-up; `Weekly Activity` staggered coral-peak bar chart with `Week` / `30D` toggle & tooltips; `Activation Trend` inline SVG spline draw-in curve), Row 2 asymmetric workspace (`Card Slots` directory + `Business` filter pill + `Personal`/`Business` chips + animated `Card Breakdown` SVG donut ring with interactive 2×2 legend filters + derived `Recent Activity` feed). Preserved 100% of existing Method 2 lifecycle actions, one-time Claim Code modal, CSV export, print slips, and Edge Function contracts (`admin-create-card`, `admin-card-actions`) with zero new dependencies or SQL migrations.

---

## v2.42.4 Changelog — Business Mode Crisp White & Frosted Liquid Glass Palette

- **Neutral Business Chrome (`css/style.css`):** Added scoped `--biz-*` liquid-glass custom properties under `body[data-profile-type="business"]` across all 4 themes (`Midnight Velvet` crisp `#F4F4F6` off-white primary + cool frosted white glass secondary; `Pastel Aura` obsidian `#1A1A1A`; `Matcha Cream` deep forest `#2A3328`; `Rose Quartz` deep plum-charcoal `#30222A`), replacing every warm peach/champagne/bronze/gold tint on Business Hero CTAs, verified mark, avatar rim, `DIRECT CONTACT & INFO` icon boxes/pills, `Menu & Price List`, section chrome, pagination dots, and `#business-modal` / `#biz-qr-modal`. Preserved Personal Mode untouched, emerald open status dot, social brand squircle colors, destructive red states, and all 10 3D Rolodex payment card gradients.

---

## v2.42.3 Changelog — Flexible Payment Card Form, Google Reviews & Business ImageCropper

- **Editing & Channel Polish (`index.html`, `css/style.css`, `js/storage.js`, `js/business.js`, `js/socials.js`, `js/cropper.js`):**
  - Made the Payment Card editor minimal and flexible: only `Payment Provider *` (plus `Custom Label *` for `custom`) is required, `Account Number`, `Account Name`, `Short Note`, and `Account QR Pass` are individually optional, and `+ Add Card` / `Update Card` enforces at least one of `Account Number` OR `Account QR Pass` (`"Add an Account Number or upload a QR Pass."`). Updated `BusinessStore` `normalizePaymentAccount` to preserve QR-only cards and drop only records missing both number and QR.
  - Added strict progressive disclosure and stale-preview cleanup (file input reset, `img.removeAttribute('src')`, object URL revocation): empty photo/QR states show only `+ Add Photo` / `Upload QR`; attached states reveal preview thumbnail, `Change`, `Crop / Adjust`, and `Remove` controls.
  - Made 3D Rolodex wallet cards and `#biz-qr-modal` adaptive: omitting number & `Copy` on QR-only cards, omitting subtitle when both name and note are empty (no stray `·`), and omitting the bottom QR strip on number-only cards.
  - Added `google_reviews` (`Google Reviews` with multicolor 4-arc Google ring + amber star SVG, search aliases, and `g.page/r/` detection) to `PLATFORM_MAP` and `ALLOWED_PLATFORMS`, plus Business Mode quick-pick pills (`facebook`, `instagram`, `tiktok`, `google_reviews`, `website`) while leaving Personal Mode pills unchanged.
  - Wired `window.ImageCropper.open(...)` + non-destructive `Crop / Adjust` into Services `Item Photo` (`Square 1:1`, `500px`, `0.85`) and Payment `Account QR Pass` (`Square 1:1` / `Portrait 3:4`, `900px`, `0.92`) with raised `#crop-modal` z-index (`2600`), Escape layering guard, `.business-modal.is-open` mobile dock retention, and cross-origin blob fetch fallback before showing the local-photo toast.

---

## v2.42.2 Changelog — Direct Contact & Info Card, 2-Button Hero, Auto-Scroll Moments & 3-Band Desktop Grid

- **Executive Web Cleanup & Contact Hub (`index.html`, `css/style.css`, `js/storage.js`, `js/business.js`, `js/moments.js`, `js/socials.js`):** Removed circular icon buttons from the Business Hero keeping strictly `Save Contact` (`.vcf` exporting all `contactNumbers[]` with CRLF sanitization) + `Book / Inquire →`; replaced `#business-quick-info` with the unified **`DIRECT CONTACT & INFO`** Bento card (`contactNumbers[]` synthesized from legacy `phone`, `Call`/`Copy` pills, Email, Website, merged 2-col Location/Hours bottom strip, and Tab 1 `Contact Numbers` mini-editor up to 5 numbers); restored the Personal-style alternating **`40%/80%` (`44%/82%` mobile) Infinite Auto-Scroll Carousel** for Business `FEATURED MOMENTS` in full-width Band 3 (hiding personal subtitle/default captions/heart stickers); defensively stripped raw `"Description:"` / `"Category:"` prefixes on `#business-services`; made `#socials` `Official Channels` full-width `1fr` when `<= 2` links (odd last spans cleanly when `>= 3`); balanced Band 2 (`repeat(2, minmax(0, 1fr))`) with strict `v2.42.1` 3D Rolodex Wallet containment and exact mobile order via `display: contents`. Zero SQL migrations or Personal Mode regressions.

---

## v2.42.1 Changelog — 3D Rolodex / Perspective Payment Wallet Stack (`css/style.css`, `js/business.js`)

- **Interactive 3D Rolodex Wallet:** Upgraded `.wallet-deck` to a true CSS 3D perspective stage (`perspective: 1100px; perspective-origin: 50% 35%`) with persistent layered `.wallet-card` nodes across depth slots `0..4`, dynamic top headroom (`0–68px`), legible peeking top-edge brand strips, desktop hover peek-up lift (`-14px`), signature 3D X-axis hinge-down fold (`walletRolodexDrop` `460ms`), reverse hinge-up rise (`walletRolodexRise` `440ms`), staggered `110ms` multi-card riffle cascade (2–4 steps) with cancellation token safety, mobile vertical swipe (`>= 36px`, button-safe), single-card desktop hover tilt, clickable pagination dots, brand-tinted pulsing floor shadow (`.wallet-floor-shadow`), locked `48×48` QR thumbnail framing (`overflow: hidden; object-fit: cover;`), and reduced-motion crossfade fallback. Zero changes to `index.html`, `js/storage.js`, or any excluded files.

---

## v2.42 Changelog — Executive Luxury Business Profile Redesign (`index.html`, `js/business.js`, `js/socials.js`, `js/moments.js`, `js/floating-dock.js`)

- **Unified Business Hero & Desktop Bento System:** Merged duplicate Business Info identity/actions into a single unified Hero Card (`#home` with banner top-left emerald open-status pill, serif title, gold Verified badge, category pill, italic tagline, micro-glass stats, and single-row Action Dock with `.vcf` `Save Contact`, `Book / Inquire →`, and circular glass icon buttons); added 2-column `Location` & `Store Hours` Bento row (`#business-quick-info` with `Open Maps ↗`); upgraded `#business-services` to support optional `<= 400px` compressed product thumbnails (removing raw field prefixes); upgraded `#socials` to `OFFICIAL CHANNELS` (`2×2` tiles with `→` arrow) and `#moments` to `Featured Moments` (mobile snap carousel with dots / desktop magazine grid with `+N more` and zero personal subtitle/caption defaults); built the 10-brand Apple Wallet-style stacked `Digital Payment Wallet` (`gcash`, `maya`, `bpi`, `bdo`, `unionbank`, `gotyme`, `seabank`, `metrobank`, `paypal`, `custom`) with legacy `paymentQrUrl` fallback, per-account `<= 800px` PNG QR upload, and white-framed scanner-safe `#biz-qr-modal`; hid empty sections completely in public `View Mode`; added asymmetric `1.32fr / 1fr` desktop Bento Grid (`is-single-col` fallback when right column empty) using pure `display: contents` wrappers so Personal Mode remains 100% untouched. Zero SQL migrations or Edge Function changes.

---

## v2.41.2 Changelog — Buyer Profile Mode Selector on Claim Screen (`index.html`, `js/claim.js`, `claim-card`)

- **Onboarding Mode Choice (`Personal` vs. `Business`):** Added a 2-column theme-aware Bento radiogroup tile selector (`role="radiogroup"` with `ArrowLeft`/`ArrowRight` keyboard switching and circular top-right checkmark badges) directly above `Claim Code` on `#mn-claim-screen`. Defaults to the unclaimed slot's pre-set `profile_type` (or `'personal'`), updates name label (`Display Name` ↔ `Business / Brand Name`), placeholder, helper text, and left-panel mode pill live (`Personal Mode Selected` ↔ `Business Mode Selected`), and sends `profile_type` to the `claim-card` Edge Function. Updated `supabase/functions/claim-card/index.ts` to strictly whitelist `'personal' | 'business'`, seed minimal empty `business_meta` (`{ servicesTitle, services: [], payments: [] }` — never leaking the buyer's login email), gracefully tolerate pre-migration schemas, preserve Auth user rollback protection, and return/audit `profile_type`.

---

## v2.41.1 Changelog — Business Profile Mode + Services & Price List (`index.html`, `js/business.js`, `002_business_mode.sql`)

- **Full Business Mode Foundation (`v2.41`) + Services & Price List (`v2.41.1`):** Added `supabase/migrations/002_business_mode.sql` (`profile_type` `'personal' | 'business'` protected from non-admin self-updates + `business_meta jsonb` on `profiles`), `window.BusinessStore` in `js/storage.js` (with `?type=business` local demo starter seed, `[]` default on remote profiles, field clamping, URL validation, and graceful local fallback), Business Mode Bento cards (`#business-info`, `#business-services`, `#business-payments`) strictly hidden in Personal Mode (`data-profile-type="personal"`), optional category filter chips (2+ categories only), 4-item auto-collapse (`View all X services` / `Show less`), 1-tap pre-filled `Inquire ->` Messenger/WhatsApp/email/phone handoff, static same-root 3-tab `#business-modal` (`Business Info` | `Services & Prices` | `Payment & QR`) with reorderable `↑`/`↓`/`Edit`/`Delete` controls, and 5-item Business Mode Floating Dock sync (`Home`, `Services`, `Channels`, `Portfolio`, `Payment` + Theme Orb). Zero impact on Personal cards or `shop.html`.

---

## v2.40.3 Mobile UX Polish — Fixed CTA Heights, Header Scrim & Scene 4 Card Window (`shop.html`)

- **Mobile Layout Fixes (`shop.html`, `css/shop.css`, `js/shop.js`):** Fixed the stretched mobile `Order via Messenger →` oval caused by `flex: 1 1 200px` in column direction by locking `.order-submit-btn` (`48px`) and `.order-demo-btn` (`44px`) to `flex: 0 0 auto`; gave `.shop-header` a compact `60px` height with top dark gradient scrim (`rgba(7,7,13,0.88) → transparent`) and `>= 44px` hit areas; redesigned mobile Scene 4 with a dedicated upper `.order-card-spacer` window (`clamp(190px, 28dvh, 240px)`), dynamically projected `cardGroup` Y-position tracking `scrollTop` 1:1, hidden `accentsGroup` spheres/torus on mobile Scene 4, single-row `QUANTITY` stepper, and scroll-safe downward-only swipe back to Scene 3; balanced the 3-zone mobile stack for Scenes 1–3 with a unified `.shop-bottom-bar` (pagination dots + `Order Now →`, centered dots on Scene 4) and compact `44px` Scene 2 feature tiles. Desktop (`>= 900px`) and `v2.40.2` 3D phone remain intact.

---

## v2.40.2 Upgrade — Flagship Brushed-Titanium 3D Smartphone & Retina OLED UI (`js/shop.js`)

- **3D Hardware & Screen Polish (`js/shop.js`):** Rebuilt `phoneGroup` (`< 4,000` triangles, zero external `.glb`) with a slim brushed-titanium outer rail (`color: 0x3a3d48, metalness: 0.90, roughness: 0.24`, `bevelSegments: 4`), hairline antenna breaks, protruding Power/Action/Volume side buttons, razor-thin rim exposing a glossy jet-black front glass bezel, recessed matte-glass rear panel with 3-lens camera island + flash/LiDAR, refined 3D Dynamic Island with front lens glint, and an additive coated-glass sheen overlay (`"high"` tier only). Upgraded screen texture to **`1024×2048` Retina Canvas** (iOS status bar, feathered Midnight Velvet Hero Card, micro-glass stat pills, `Flow's note` waveform bars, `Memory Book` miniature diary, real colored Instagram/TikTok/Spotify/Game ID badges, `Favorite Moments` strip, bottom floating dock & home indicator) with automatic `assets/images/mn-phone-screen.jpg` aspect-cover screenshot override.

---

## v2.40.1 Hotfix — WebGL Z-Depth, Reverse-Swipe Phone Visibility & Button Spacing (`shop.html`)

- **4 Targeted Fixes (`shop.html`, `css/shop.css`, `js/shop.js`):** Separated starfield (`z ∈ [-14, -3.5]`) and `accentsGroup` (`z = -1.85`, `-2.6` in Scene 4, spheres `r >= 2.55`, torus `rotX: 0.32`, explicit `renderOrder`) strictly behind the card/phone plane; added deterministic `activeSceneTl` / `nfcLoopTl` / `nfcLoopTimer` kill & reset on every `goToScene()`, absolute coordinates, flip reset on leaving Scene 4, brushed silver-titanium phone rim + self-lit `emissiveMap` screen, and side-by-side Scene 3 tap framing (`phoneGroup.x = -0.78`, `cardGroup.x = 0.92`) leaving ~65–70% of the screen visible; moved `Replay Tap` cleanly into `.scene-copy--nfc` and reserved clear bottom space for `Flip Card` / `Show Front` below the card on both desktop and mobile with frustum-clamped Scene 4 X-offset away from the left nav.

---

## v2.40 Changelog — Smart-Adaptive Level 2 WebGL + GSAP Showcase (`shop.html`)

- **Three.js + GSAP Shared-Stage Upgrade (`shop.html`, `css/shop.css`, `js/shop.js`):** Upgraded the standalone promotional showcase with a native ES `<script type="importmap">` loading **Three.js `0.170.0`** + **GSAP `3.12.5`** (zero build step) and a 3-tier `window.PERF_TIER` engine (`high` / `lite` / `fallback` with dynamic `import('three')` safety net for offline/blocked networks). Built one persistent volumetric rounded metallic **M&N Card** with `RoomEnvironment` PMREM studio lighting, dual orbiting rim lights, UV-normalized `mn-card-front.jpg` / `mn-card-back.jpg` artwork (with procedural `<canvas>` fallback textures), persistent 3D smartphone with stylized canvas profile screen, floating crystal cube/spheres/torus, `3` concentric 3D NFC ripple rings, deep starfield (`1100` High / `320` Lite), warp-ring circular wrap transition, crisp DOM `M&N Card Detected` banner, interactive front/back card flip, and preserved Messenger pre-filled order flow. Zero edits to the existing profile card, auth, admin, or Supabase files.

---

## v2.39 Changelog — Standalone 4-Scene Dark-Space Promotional & Order Showcase (`shop.html`)

- **Isolated Promotional Landing Page (`shop.html`, `css/shop.css`, `js/shop.js`):** Added a 100% standalone, zero-dependency 4-scene cosmic showcase using the actual matte black `assets/images/mn-card-front.jpg` & `mn-card-back.jpg` artwork (with built-in CSS/SVG fallbacks), DPR-capped starfield canvas, left vertical nav rail + pagination dots, 4-dot glass menu with optional `Auto-Tour` toggle, hash deep-linking (`#overview`, `#features`, `#nfc`, `#order`), Scene 1 3D tilt hero + floating cube/spheres, Scene 2 smartphone + 5 orbiting feature tiles with tooltips, Scene 3 replayable NFC contactless tap demo with concentric ripples & `M&N Card Detected` banner, and Scene 4 interactive 3D front/back card flip + Messenger pre-filled order flow (`https://m.me/61596858306428`). Zero edits to the existing profile card, auth, admin, or Supabase files.

---

## v2.38.1 Patch — Interactive Micro-Glass Hero Stat Pills

- **Hero Card Stats Row (`#home` / `.hero-stats`) (`index.html`, `css/style.css`):** Upgraded `Visits`, `Followers`, and `Likes` from middot-separated plain text into 3 theme-aware rounded micro-glass pills with inline `13×13px` SVGs (`eye`, `user-plus`/`user-check`, outline/`filled` rose `heart` pop), calm read-only `Visits` surface + `+1` delta hook, tactile hover lift/press states, distinct bronze/rose `aria-pressed="true"` glass washes across all 4 themes, `>= 44px` mobile hit areas via `::after`, and responsive wrap safety down to `360px`. `js/stats.js` and all other sections unchanged.

---

## v2.38 Changelog — Compact Hero Card Redesign & Removed Duplicate Player Bar

- **Hero Card (`#home`) Strictly Scoped Redesign (`index.html`, `css/style.css`, `js/main.js`):** Removed the duplicate `NOW PLAYING` bar (`.hero-player-wrap` / `.hero-player`) and its unused CSS rules while keeping the `Flow's note` music player (`js/music.js`) intact and null-safe. Scaled Hero typography smaller/cleaner, kept the full-bleed feathered banner with `Change` pill top-right, right circular avatar + camera badge, added a theme-aware hairline `.hero-divider`, and moved live `Visits · Followers · Likes` inline beside the compact `Edit` pill in `.hero-bottom-row` across all 4 themes (`data-mode="view"` gating preserved).

---

## v2.37 Changelog — Mobile Typography, Editable Moments Header, Quick-Pick Scroll & Strict Game Limits

- **Refined Mobile Typography & Spacing Scale (`css/style.css` — `< 768px` only):** Tightened Hero (`1.25rem–1.45rem` name, `0.8125rem` handle, `0.9375rem` stat counts, `0.72rem` labels), Bento card padding (`14px`, `12px` stack gap), section titles (`1.05rem–1.2rem`), header pills (`32px` visual with `::after` `>= 44px` hit areas), Socials `2`-column truncation, Moments captions (`0.75rem`), and Game rows (`36×36px` icon, `0.82rem` title, `0.74rem` IGN/ID) while keeping all `<input>`, `<textarea>`, `<select>` elements at `16px` on mobile.
- **Editable `Favorite Moments` Heading & Subtitle (`index.html`, `css/style.css`, `js/storage.js`, `js/moments.js`):** Added discreet pencil button (`.moments-title-edit-btn`, hidden automatically in `data-mode="view"`) and static same-root `#moments-header-modal` (`28`-char heading, optional `56`-char subtitle hidden cleanly when blank, live counters, `Reset`, `Cancel`, `Save`) backed by `MomentsStore.getHeader()` / `saveHeader()` (`localStorage` fallback key `profile_moments_header_v1`, scoped per slug in Supabase mode, gracefully attempting optional `profiles.moments_title` / `moments_subtitle` columns without throwing if absent).
- **Quick-Pick Chip Horizontal Scroll (`js/main.js`, `js/games.js`, `js/socials.js`, `css/style.css`):** Added shared `window.enableHorizontalChipScroll(stripEl, wrapperEl)` supporting desktop fine-pointer edge-hover auto-scroll (`44px` zone), vertical wheel-to-horizontal scrolling, click-and-drag (`>= 6px` threshold so drags never click chips), smooth touch swipe, dynamic `data-scroll-start` / `data-scroll-end` fade masks, and subtle desktop hover scrollbar across `#game-modal` and `#social-modal`.
- **Strict Per-Game Input Limits & Validation (`js/games.js`, `js/storage.js`):** Enforced per-preset `min`/`max`, `inputmode`, `pattern`, live `input`/`paste` sanitization, inline `len/max` counter with brief max-limit pulse, inline submit errors (never `window.alert()`), and defense-in-depth sanitization inside `GamesStore.add` / `update` across all 15 presets (including MLBB `6–11` / `4–5` digits, Roblox `3–20` `[A-Za-z0-9_]`, CODM `10–19` digits, Riot ID `Name#TAG` max `22`, Genshin/HSR/WuWa `9–10` digits, HOK `6–18` digits, PUBG/FF `7–12` digits, Minecraft `3–16`, Steam `6–10`, COC `#` + `4–10`, and Custom caps).

---

## v2.36 Changelog — Method 2 (Pre-Made Card + One-Time Claim Code)

- **PostgreSQL Schema, RLS & Storage (`supabase/migrations/001_method2_schema.sql`):** Added multi-tenant schema where `profiles.id` (`uuid`) is decoupled from nullable unique `user_id` (`auth.users.id`), private `card_claims` table (zero client RLS policies), child tables (`socials`, `moments`, `notebook_pages`, `game_accounts`, `audio_preferences`), `admin_audit_logs`, self-escalation protection trigger, atomic `increment_card_visit(card_slug)` RPC, and `mn-media` Storage bucket with folder-scoped owner RLS.
- **3 Deno Edge Functions (`supabase/functions/`):** Implemented `admin-create-card` (single/batch `1–50`, unambiguous `MN-XXXX-XXXX`, per-slot salt + SHA-256 + optional pepper), `claim-card` (public lockout rate-limiting, constant-time compare, atomic claim, Auth user rollback safety, hash wipe on claim), and `admin-card-actions` (`list_cards` with server-side owner email join & live KPIs, `regen_code`, `set_status`, `toggle_verified`, `send_reset`, `reset_to_unclaimed`, `delete_card`).
- **Frontend Multi-Tenant Auth & UI:** Added `js/config.js` (public config + `resolveCardUrl(slug)`), `js/supabase-client.js` (`window.AppAuth` + `window.AppCard` + graceful local fallback), `login.html` / `js/login.js`, `admin.html` / `css/admin.css` / `js/admin.js` (top-bar only, dynamic KPI `%`, Single/Batch slot modal, CSV export, `@media print` sleeve slips, 2-step slug-typed destructive confirm), `js/claim.js`, and static state shells inside `index.html` (`Claim your card` split desktop / centered mobile, `Card not found`, `Unavailable / Suspended`, `[data-mode="view"]` edit-control hiding).
- **Storage Adapters (`js/storage.js`):** Preserved 100% `localStorage` demo fallback when unconfigured or without `?u=<slug>`; wired Supabase CRUD, Storage upload/delete (`{profile_id}/{section}/{uuid}.jpg`), and `increment_card_visit` RPC when active.

---

## v2.35.1 Patch

- **Default Socials & Game IDs Branding Cleanup (`index.html`, `js/games.js`, `js/storage.js`):** Replaced all old placeholder social handles (`@delmiesun`, `@anlusher`, `@tiktok`, `@twitter/X`, `@spotify.com`, `@github.com`) and default game IGNs (`AugustFlow.`, `AeriFlow`, `August.`) — plus matching static `href` roots, `aria-label` text, and modal placeholders — with **`M&N Card`** while keeping all platforms, game titles, and numeric IDs (`482910384 (3029)`, `6948201735281`, `104928371`) intact. Added safe one-time `localStorage` migrations inside `SocialsStore` (`profile_socials_v1`) and `GamesStore` (`profile_game_accounts_v1`) that upgrade only exact untouched legacy defaults and preserve all user-customized entries.

## v2.35 Changelog

- **Slim Compact Mobile Bento (`max-width: 767px` ONLY — Desktop Unchanged) (`index.html`, `css/style.css`, `js/music.js`, `js/notebook.js`, `js/profile.js`):**
  - Tightened mobile rhythm (`10px` side padding / `8px` at `<= 375px`, `10px` grid gap, `18px` outer card radius, `12px` card padding, `28px–30px` compact header action pills with invisible `44px` hit expansion).
  - Compacted Hero Card (`2.4:1` top-anchored feathered banner, `62px` avatar, untouched default welcome badge hidden on mobile via `data-is-default="true"`, single-line inline `Visits · Followers · Likes` + right-aligned `Edit` pill, and `42px` single-row `NOW PLAYING` capsule with `data-short-time` timer and hairline bottom progress bar).
  - Built a true 2-column mobile Row 2 (`1.24fr : 1fr`) pairing a compact `Flow's note` bio card with a tappable `Memory Book` mini-cover tile (`68px × 91px` `3:4` hardcover, `data-count-short` `3P` pill, live `v2.30` eyebrow; tapping anywhere opens full-screen `v2.31` Focus Mode).
  - Mounted the exact same `.flow-player` DOM node into `#flow-player-mobile-slot` directly below Row 2 on `< 768px` (restored into `.note-card` on `>= 768px`) as a `~62px` full-width slim dark music strip (`42px` art, title/artist, Play/Pause, Next, `Change` pill, and `2px` bottom progress bar).
  - Compacted `#socials` into a `2 × 3` micro-tile grid (`46px` min-height, `26px` badges, preserved `v2.27` arrowless look), `#moments` into a `168px` peek carousel (`46%` / `62%` cards with bottom overlay pills), `#games` into slim `50px` rows (`34px` icons + compact `Copy` pill), slim single-row footer (`v2.27` arrowless Facebook capsule), and tighter `.dock-mobile` clearance.

## v2.34 Changelog

- **Upgraded `#social-modal` Platform Picker & Inline Brand Logo Squircles (`index.html`, `css/style.css`, `js/socials.js`):** Replaced the detached icon box + native `<select>` with a zero-dependency searchable frosted-glass combobox (`role="combobox"` / `role="listbox"`) mirroring `v2.20`'s `#game-modal`. Added crisp inline SVG brand squircles for all 14 platforms with automatic light/dark contrast adaptation (ensuring `TikTok`, `X`, `GitHub`, and `Threads` pop cleanly in `Midnight Velvet`), right-edge-faded quick-pick chips (`Instagram`, `TikTok`, `Facebook`, `YouTube`, `GitHub`), live alias search with `"Use Website / Custom"` fallback, full keyboard nav (`ArrowDown`/`ArrowUp`/`Enter`, first `Escape` closes only dropdown), non-destructive label/placeholder auto-sync, bare-domain `https://` normalization on blur, `16px` mobile search/inputs, and clipping-safe bottom-sheet scrolling. Preserved `SocialsStore`, Edit/Reorder/2-step Remove, and `v2.27` arrowless `#socials` tiles.

## v2.33.1 Hotfix

- **Fixed Horizontal Scrolling in `Favorite Moments` Edit Mode (`css/style.css`, `js/moments.js`):**
  - Made `.moments-viewport` the true native horizontal scroller during `#moments.is-editing` (`overflow-x: auto; overflow-y: hidden; touch-action: pan-x pan-y; overscroll-behavior-x: contain; scroll-snap-type: x proximity;`) with `transform: none !important; width: max-content; min-width: 100%;` on `.moments-track` and explicit non-percentage card widths (`clamp(240px, 68vw, 310px)` mobile / `clamp(270px, 30vw, 320px)` desktop; `+ Add` slot `clamp(170px, 46vw, 220px)`), eliminating clipped cards and keeping `0px` document overflow at `360px`–`1440px`.
  - **No `<` / `>` scroll arrows:** Provided 4 unobstructed scroll methods — native touch/trackpad swipe, invisible `56px` desktop edge-hover auto-scroll (float accumulator, clamped `dt`, stops immediately over buttons/chips), desktop mouse click-and-drag (ignoring buttons), and smart mouse wheel assist (passes through at boundaries) — plus a subtle thin theme-aware scrollbar and desktop card hover polish (disabled under `prefers-reduced-motion`). Preserves `scrollLeft` on edits and smoothly scrolls newly added cards into view.

## v2.33 Changelog

- **Enlarged `Favorite Moments` Carousel & Full-View Photo Lightbox (`index.html`, `css/style.css`, `js/storage.js`, `js/moments.js`):**
  - Enlarged `.moments-track` while keeping the `v2.10` alternating `40% / 80%` parity-safe loop (`380px` / `gap: 16px` desktop `>= 1024px`, `320px` tablet `768px`–`1023px`, `275px` mobile `< 768px`), softened edge fade masks (`3%` desktop / `2%` mobile), added subtle hover/focus-only circular magnifying-glass icon on desktop, and zero `"Click to zoom"` / `"Swipe"` clutter.
  - Extended `window.MomentsStore` schema with backward-compatible `createdAt` (`add()` stamps both `createdAt` and `updatedAt`; `update()` preserves original `createdAt`; built-in defaults stay `""` with no fake dates; `TODO` note for Supabase `moments.created_at timestamptz default now()`).
  - Added static same-root `#moment-lightbox` (`z-index: 1700`, blurred backdrop, `object-fit: contain` uncropped image frame, desktop obsidian metadata pill with emoji/caption/date/counter, mobile stacked card + top counter pill, `.is-mobile-lightbox` host-width fallback, canonical ID lookup for cloned loop cards, click-vs-drag/reaction/edit guards, `ArrowLeft`/`ArrowRight`/swipe/`Escape`, adjacent image preload, dock hiding, and `prefers-reduced-motion` calm fade).

## v2.32 Changelog

- **Removed Instagram from Floating Dock (`js/floating-dock.js`, `index.html`):** Deleted the `Instagram` external link item from `DOCK_ITEMS`, removed the unused `external` flag and branch, and removed the `<noscript>` fallback Instagram anchor inside `#floating-dock`. Preserved the desktop `.dock-divider` separating the 5 section icons (`Home`, `About`, `Socials`, `Moments`, `Games`) from the `Theme Orb`, mobile 5-tab + `Theme Orb` pill, spring magnification, tooltips, scroll-spy, and the `#socials` Bento card unchanged.

## v2.31 Changelog

- **Memory Book Focus Mode Animation (`index.html`, `css/style.css`, `js/notebook.js`):** Added strictly the single Focus Mode motion sequence via static same-root `#notebook-focus-overlay` (`z-index: 1600`, theme-aware `backdrop-filter: blur(14px)` with non-blur fallback, `44px` close button, `.is-mobile-focus` host-width scaling):
  - Single-node **FLIP zoom** gliding the live `.notebook-3d` (and action bar) from Row 2 to viewport center while invisible spacers prevent Bento card collapse behind the blur.
  - **Option 1 Open (`0.5x` slow-mo):** `--nb-zoom-dur: 760ms`, `--nb-cover-dur: 1200ms`, `--nb-page-dur: 1100ms`, `--nb-reverse-step: 260ms`, subtle 3D presentation tilt (`rotateX(8deg) rotateY(-10deg) rotateZ(-1.5deg)`) leveling flat to `0deg`, direct cover unfold to Page `01` (zero cascade/flutter preview flips, zero idle float loop), and directional moving sheen sweep across turning faces.
  - **Slow-mo manual flips & Reverse Close Flip:** Turning pages uses calm `1100ms` duration + moving sheen; closing (`×`, scrim, `Escape`, Cover/Close) staggers open sheets back descending (capped at `4` visible steps), folds the cover shut, and FLIP-returns to Row 2 while unblurring.
  - **Z-Index & `Escape` Layering:** Raised `#add-photo-dialog` / backdrop to `2160` / `2150` so editing notes (`2200`), adding photos (`2160`), and cropping (`2500`) stack cleanly above Focus Mode (`1600`), with `Escape` priority `#crop-modal` → `#notebook-note-modal` / `#add-photo-dialog` → `#notebook-focus-overlay` and calm fade fallback under `prefers-reduced-motion: reduce`.

## v2.30 Changelog

- **Dynamic `Memory Book` Closed-Cover Eyebrow (`css/style.css`, `js/profile.js`, `js/notebook.js`):** Replaced the hardcoded `"Aeri's Diary"` cover kicker with a live `[data-notebook-eyebrow]` / `.notebook-cover__eyebrow` element synced to `window.ProfileStore` and the `mn:profile-updated` custom event dispatched by `js/profile.js` on initial load, `Save Profile`, and `Reset Defaults` (zero direct `localStorage` calls in `js/notebook.js`). Added `formatDiaryEyebrow()` with `COVER_OWNER_MODE = 'displayName'` default (`"M&N DIARY"` for default/empty names, smart first-name extraction, proper possessive `"LUCAS' DIARY"` / `"NATHANIEL'S DIARY"`), dynamic cover `aria-label`, single-line ellipsis safety, and centered cover lockup preservation across re-renders.

## v2.29.1 Hotfix

- **Restored Full-Bleed Memory Book Hardcover & Emblem Clearance (`css/style.css`):** Fixed the `v2.29` regression where `position: relative;` on `.notebook-cover-sheet .sheet-front` overrode `.sheet-front { position: absolute; inset: 0; }`, collapsing the matte cover height and causing the top-right `✦` sparkle badge to collide with `[data-notebook-eyebrow]`. Consolidated into a single rule with `position: absolute; inset: 0; width: 100%; height: 100%; box-sizing: border-box; backface-visibility: hidden;`, full-height `height: 100%` left spine groove, isolated `position: absolute; top: 16px; right: 16px; z-index: 2;` sparkle emblem (`12px` / `26px` `<= 380px`), and `48px` top clearance on the centered lockup while keeping `v2.30` dynamic eyebrow sync, `v2.29` editable diary notes, and `v2.28` removals intact.

## v2.29 Changelog

- **Optically Centered Cover Lockup (`css/style.css`):** Centered `.cover-title-block` both horizontally and vertically inside the matte charcoal hardcover with `--spine-width: 10px` left optical offset (`padding: 20px 18px 20px calc(18px + var(--spine-width))`) and absolute top-right sparkle emblem while preserving `v2.30`'s dynamic `[data-notebook-eyebrow]` sync and `v2.28` removals.
- **Editable Per-Spread Left-Page Diary Notes (`index.html`, `css/style.css`, `js/storage.js`, `js/notebook.js`):** Extended `window.NotebookStore` schema with `noteLabel` (max `32`) and `noteText` (max `220`), backward-compatible legacy backfill (Page 1 defaults `"VOL. 01 • KEEPSAKES"` / `"cozy moments &\nsnapshots"` only when unset; preserves explicitly cleared `""`), optional 3rd `{ noteLabel, noteText }` parameter on `addPage()`, and `async updatePageNote(pageId, { noteLabel, noteText })` (future `notebook_pages.note_label` / `note_text` columns). Mapped Cover `.sheet-back` → `pages[0]` and photo leaf `i` `.sheet-back` → `pages[i + 1]`, added subtle top-right `.notebook-note-edit-btn` (`>= 44px` mobile hit area, event-isolated so taps never trigger flips/swipes), static same-root `#notebook-note-modal` (desktop frosted dialog / mobile `.is-mobile-sheet` bottom sheet with live `0 / 220` counter, `Clear`, `Cancel`, `Save Note`), and optional diary fields in `+ Add Photo`.

## v2.28 Changelog

- **Memory Book Helper Text Cleanup (`index.html`, `css/style.css`, `js/notebook.js`):** Removed only the 3 visible helper labels (`Interactive Notebook • Flip to browse`, `Tap to open`, and `← Tap to close`) plus dead `.cover-open-hint` and `.memory-book-caption` CSS rules (leaving `.sheet-endpaper-hint` for `← Flip back` memo pages intact). Right-aligned `.memory-book-footer` (`justify-content: flex-end`) for the remaining sticker pill, kept balanced `.sheet-endpaper` top-down spacing, added keyboard `tabindex="0"` + `:focus-visible` ring + `Enter`/`Space` open/close support on the cover/book, updated the inside-left `aria-label` to `"Previous page or close Memory Book"`, and preserved the 4 bottom action bar controls and all 3D flip/upload flows.

## v2.27 Changelog

- **Removed External-Link `↗` Arrows (`index.html`, `css/style.css`, `js/socials.js`):** Removed diagonal `↗` external-link arrow SVGs and unused CSS/hover-nudge rules from all `#socials` tiles (static HTML + dynamic rendering, rebalancing mobile right-side padding) and from the Footer `.footer-fb-pill` (symmetric `0 20px 0 10px` padding, `0 18px 0 9px` `<= 380px`). Preserved functional chevrons/arrows (Memory Book prev/next, Edit Mode `↑`/`↓`, `#game-modal` dropdown chevron, `×` close buttons) and descriptive `aria-label` attributes (`opens in a new tab`).
- **Official `M&N CARD` Logo Wiring (`index.html`, `js/loader.js`):** Wired `assets/images/mn-logo.jpg` into `<link rel="icon">`, `<link rel="shortcut icon">`, `<link rel="apple-touch-icon">` (`?v=2.27`), `<meta property="og:image">`, and the `v2.13` Breathing Aura Loading Curtain inside a rounded `.mn-curtain__logo-frame` badge (`border-radius: 28px`, theme-aware rim/shadow, zero `filter: invert(1)`), hiding the fallback HTML wordmark whenever the logo loads cleanly and revealing it gracefully on `error`. Added fallback note: `assets/images/mn-logo.jpg` is not yet uploaded and no local image tool (Pillow/ImageMagick) was present to generate cropped PNG favicon derivatives (`favicon-32.png` / `favicon-192.png` / `apple-touch-icon.png`).

## v2.26 Changelog

- **Micro-Copy Cleanup (`index.html`, `css/style.css`, `js/socials.js`):** Removed `• Official Page` (`.footer-fb-pill__tag`) from the footer Facebook pill (keeping `#1877F2` badge, `Follow us on Facebook`, and `↗` arrow), removed the visible `"visit"` word from all `#socials` tiles in both static HTML and dynamic `js/socials.js` (keeping crisp inline SVG `↗` with descriptive `aria-label` and reduced-motion-safe hover nudge), and deleted the `"Tap to copy ID or add your game"` subtitle from `#games` so the header aligns cleanly with `Edit` / `+ Add Game`.
- **Default Identity Migration to `M&N Card` (`index.html`, `js/storage.js`, `js/profile.js`):** Updated Hero default display name (`M&N Card`), handle (`@mncard`), avatar initials fallback (`MN`), favicon initials (`MN`), metadata/OG/tab title (`M&N Card — The Mark of Connection`), and `#profile-modal` placeholders. Added safe one-time migration inside `ProfileStore.get()` that upgrades untouched legacy defaults (`"Aeri / AugustFlow"`, `"Aeri/AugustFlow"`, `"Aeri / August Flow"`, `"@augustflow"`) to `M&N Card` / `@mncard` while leaving all custom user profiles untouched, and prevented duplicate browser tab titles in `js/profile.js`.

## v2.25 Changelog

- **Footer Redesign — Single Facebook Page Glass Capsule (`index.html`, `css/style.css`):** Replaced the 4 generic circular footer social icons (Instagram, Pinterest, Spotify, GitHub) with one cohesive, theme-aware **`Follow us on Facebook · Official Page ↗`** glass capsule CTA linking exclusively to `https://www.facebook.com/profile.php?id=61596858306428` (`target="_blank" rel="noopener noreferrer"`, descriptive `aria-label`). Updated footer branding to **`M&N CARD`** / **`THE MARK OF CONNECTION`** with subtle **`© 2026 M&N Card`** caption below `.footer-card`, hid the `Official Page` tag cleanly below `420px` so `360px` screens stay crisp on one line (`>= 48px` height), preserved total `110px` (+ safe-area) clearance above the Floating Dock, added `prefers-reduced-motion` static hover fallbacks, and left `#socials` (*My Socials & Links*) completely untouched.

## v2.24 Changelog

- **Memory Book `+ Add to Notebook` Stacking & Premature-Close Fixes (`index.html`, `css/style.css`, `js/notebook.js`, `js/cropper.js`):** Fixed desktop `z-index` inversion where transparent `#add-photo-backdrop` (`z-index: 800`) covered `#add-photo-dialog` (`z-index: 600`) and caught every modal click as a scrim dismiss (now `#add-photo-backdrop` `1100`, `#add-photo-dialog` `1110`, safely below `#crop-modal` `2500`). Excluded `.add-photo-backdrop` from the generic desktop `var(--z-modal-backdrop)` rule, stopped click propagation inside `#add-photo-dialog` and `#crop-modal`, and guarded `document` outside-click / `Escape` listeners with `event.composedPath()`, `isCropperOpen()`, and `isSaving` so `ImageCropper` handoffs never close the upload modal behind it.
- **Empty-Photo Validation, Preview Controls & Safe Save Lifecycle (`index.html`, `css/style.css`, `js/notebook.js`):** Switched `#notebook-save-btn` to explicit `type="button"` with clickable `aria-disabled="true"` muted styling when empty (highlighting the dashed picker for `2s`, showing inline `"Please select a photo first"`, and focusing the picker), upgraded the selected photo preview to show truncated filename + size with theme-aware **`Replace`** and **`Adjust`** re-crop buttons, preserved `pendingFile` and typed caption when canceling `ImageCropper`, and wrapped `NotebookStore.addPage()` in `try/catch` with `console.error('[MemoryBook]', err)` and inline/toast feedback (never closing on error or inside `finally`).

## v2.23 Changelog

- **Phone-Simulator-Safe `#crop-modal` Placement (`index.html`, `js/cropper.js`, `css/style.css`):** Removed runtime `document.body.appendChild()` teleportation in `ensureDom()` and placed `#crop-modal-backdrop` + `#crop-modal` statically right after `#moment-modal` as same-root siblings so `#crop-modal` stays trapped properly inside desktop mobile-simulator frames instead of escaping behind them. Added explicit `width: 100%; height: 100%;` on `.crop-modal-backdrop` and replaced `100vw` bounds with `100%` on `.crop-modal`.
- **Dual Mobile Bottom-Sheet Trigger (`.is-mobile-sheet`):** Added `syncMobileSheetClass()` measuring rendered host width (`backdropRect.width || modalRect.width || clientWidth`) on open, `ResizeObserver`, and `window.resize`; scoped `@media (min-width: 768px)` desktop dialog rules with `:not(.is-mobile-sheet)` so narrow `< 768px` simulator frames always display the mobile bottom sheet even when `window.innerWidth` is desktop-wide.
- **Hardened Local Image Loading & Error Diagnostics (`js/cropper.js`):** Switched `File`/`Blob` loading to prefer `FileReader.readAsDataURL()` (falling back to `URL.createObjectURL()` only if needed), checked `isRemoteCrossOrigin()` via `URL.origin` before setting `img.crossOrigin = 'anonymous'` (never on `data:`, `blob:`, or same-origin `assets/`), guarded `open()` with `session.openToken` and eager `closeTimerId` cleanup to prevent races, verified `img.complete && img.naturalWidth > 0` before canvas drawing, and restricted `"Choose a local photo to crop or adjust"` strictly to `SecurityError` / remote cross-origin failures (logging `console.warn('[ImageCropper]', err)` with `"Couldn't open that image — try a JPG, PNG, or WEBP file"` for local failures).

## v2.22 Changelog

- **Mobile `#crop-modal` Visibility & Stacking Fixes (`index.html`, `js/cropper.js`, `css/style.css`):** Moved `<script src="js/cropper.js" defer></script>` into `<head>` before `main.js`/`notebook.js`/`moments.js`/`profile.js`, added `.crop-modal[hidden], .crop-modal-backdrop[hidden] { display: none !important; }` (preventing `display: flex` from overriding `hidden`), guaranteed direct `document.body` mount in `ensureDom()`, switched canvas sizing/drawing to post-show `requestAnimationFrame()` + `ResizeObserver` (eliminating `0×0` mobile canvas bugs), and added `body.crop-modal-open` scroll-lock / `.dock-mobile` restoration only when no parent modal remains open.
- **Full-Height Mobile Bottom Sheet (`~94dvh`, `max-width: 767px`):** Upgraded mobile cropper into an edge-to-edge bottom sheet with grab handle, `#18181D` dark crop stage (`max-height: 46dvh`, zero side padding), white L-shaped corner brackets, fade-out `"Pinch to zoom · Drag to pan"` gesture hint pill, scrollable `.crop-controls` with right-edge-faded preset chips, styled accent-filled Zoom & zero-tick Angle sliders, single-line 4-column `-90°`/`+90°`/`Flip`/`Reset` row (`>= 44px`), and sticky pinned `0.38fr / 0.62fr` `Cancel` / `Apply Crop` footer above `env(safe-area-inset-bottom)`.

## v2.21 Changelog

- **Mobile Bottom Glass Tab Pill Motion Upgrade (`js/floating-dock.js`, `css/style.css`):** Upgraded ONLY the mobile dock (`max-width: 767px`, strictly 5 section icons `Home`, `Music`, `Socials`, `Moments`, `Games` + hairline divider + `Theme Orb`, excluding Instagram on mobile while leaving the desktop dock unchanged) with:
  - Clipping-safe frosted glass `::before` backdrop so lifted icons and tooltips never clip on iOS Safari / Chrome.
  - GPU-only mobile damped spring engine (`transform: translate3d(0, y, 0) scale(s)`, zero width/height reflow, clamped `dt`, auto-pausing `rAF`).
  - **Thumb-Scrub Wave Magnification** (`1.28x`/`-6px` peak, `1.18x`/`-4px` on `Theme Orb`, cosine bell falloff, viewport-clamped floating tooltip, optional `navigator.vibrate(8)`, vertical `> 90px` cancel-without-navigating, click double-fire suppression).
  - **Spring Tap Bounce + Neighbor Ripple** (`1.24x`/`-5px` tap peak + `40ms` delayed `1.12x`/`-2px` neighbor ripple) and **Sliding Scroll-Spy Active Pill** (`.dock-mobile__indicator`) driven by `IntersectionObserver` with full `prefers-reduced-motion`, resize, and `visibilitychange` hygiene.

## v2.20 Changelog

- **Real Game Logos & Squircle Framing (`assets/images/games/*.jpg`, `js/games.js`, `css/style.css`):** Normalized all 14 uploaded `.jpg` logos to lowercase case-safe filenames (`mlbb.jpg`, `roblox.jpg`, `codm.jpg`, `valorant.jpg`, `wildrift.jpg`, `genshin.jpg`, `hsr.jpg`, `wuwa.jpg`, `hok.jpg`, `pubgm.jpg`, `freefire.jpg`, `minecraft.jpg`, `steam.jpg`, `coc.jpg`) and wired them through `createGameBadgeEl()` into Game rows (`42px`), Quick-Pick chips (`18px`), Dropdown trigger (`28px`), and Dropdown option rows (`32px`) with translucent dark/light rim framing and automatic colored letter-badge fallback on `error` or `Other / Custom Game`.
- **Custom Searchable Frosted-Glass Game Dropdown & `color-scheme` Fix (`index.html`, `css/style.css`, `js/games.js`):** Replaced native `<select id="game-preset-select">` with an accessible combobox (`role="combobox"` / `role="listbox"`) featuring live search across `name`/`shortCode`/`key`/`aliases`, always-reachable `Other / Custom Game` fallback on no-match, format hints, warm accent checkmark/hover tints, keyboard navigation (`ArrowDown`/`ArrowUp`/`Enter`, first `Escape` closes only dropdown), right-edge fade mask on quick-pick chips, and global `color-scheme` + explicit `<select>`/`<option>` dark-mode styling so secondary native selects stay legible in `Midnight Velvet`.

## v2.19 Changelog

- **Smart Dynamic PH Game Presets (`js/games.js`, `index.html`, `css/style.css`):** Replaced the generic 3-field Add Game popover with a theme-aware `#add-game-dialog` modal (desktop frosted `460px` dialog / mobile bottom sheet with `16px` inputs and `.dock-mobile` auto-hide) featuring 6 quick-pick PH chips (`MLBB`, `Roblox`, `CODM`, `Valorant`, `Genshin`, `HOK`), 14 tailored PH presets (`mlbb`, `roblox`, `codm`, `valorant`, `wildrift`, `genshin`, `hsr`, `wuwa`, `hok`, `pubgm`, `freefire`, `minecraft`, `steam`, `coc`) + `Other / Custom Game`, dynamic per-game fields (`mlbb` side-by-side `User ID`/`Server ID`, `roblox` `@username` stripping, `valorant`/`wildrift` `Name#TAG` validation, `coc` `#TAG` normalization), live compact preview strip, and dynamic Copy button labels (`Copy ID`, `Copy @User`, `Copy UID`, `Copy Riot ID`, `Copy Tag`, `Copy Code`).
- **`window.GamesStore` & Full Edit/Delete/Reorder (`js/storage.js`, `js/games.js`):** Added async `window.GamesStore` keeping `profile_game_accounts_v1` with automatic zero-crash legacy v2.0 migration (`{ game, ign, idNumber }` → unified `{ gameKey, fields, primaryMeta, highlightPill, copyValue, copyLabel, sortOrder }`), safe Edit Mode (`↑`/`↓` reorder, Edit pre-filled preset modal, 2-step inline Delete, dashed `+ Add Game` slot), empty state, and owner-auth wrapper `[data-role="games-controls"]`.

## v2.18 Changelog

- **Engagement Stats Bar (`index.html`, `css/style.css`, `js/stats.js`):** Replaced `Following / Followers / Likes` in the Hero Card with a read-only **`Visits`** counter (eye SVG + temporary `+1` micro-badge on new visits/card scans, `aria-live="polite"`) and two interactive theme-aware frosted glass capsule toggles: **`Followers`** (user-plus ↔ user-check SVG, accent active tint) and **`Likes`** (outline ↔ `#FB7185` solid heart with subtle pop). Added compact formatting (`1.3K`, `1M`) with exact integer `title`/`aria-label`, `>= 44px` mobile tap heights, and calm `@media (prefers-reduced-motion: reduce)` handling.
- **Database-Ready `window.StatsStore` (`js/storage.js`):** Added `profile_stats_v1` adapter with `get()`, `recordVisit({ force, cooldownMs })`, `toggleFollow()`, and `toggleLike()`. Detects NFC/QR scan params (`?src=card|nfc|qr`, `?scan=1` auto-cleaned via `history.replaceState`), enforces `sessionStorage` + 30-min anti-spam cooldown, skips inflation when `window.AppAuth?.isOwner === true`, sanitizes corrupted/negative values, clamps decrements `>= 0`, and includes a Supabase `increment_profile_visit` RPC migration note.

## v2.17 Changelog

- **Full-Card Atmospheric Wash Hero Banner (`index.html`, `css/style.css`, `js/main.js`):** Replaced the fixed-height `.hero-banner` strip and negative `margin-top` overlap on `.hero-profile-row` with a full-bleed background layer (`position: absolute; inset: 0; z-index: 0; pointer-events: none;`) inside an isolated `.hero-card`, eliminating the horizontal cutoff seam completely.
- **Theme-Adaptive Blur Mask & Mist Veil (`css/style.css`):** Added `--hero-wash-rgb` across all 4 themes (`255, 255, 255` Pastel Aura, `20, 20, 28` Midnight Velvet, `252, 250, 244` Matcha Cream, `255, 249, 251` Rose Quartz) driving a progressive vertical blur layer (`.hero-banner::before`, `blur(18px)` desktop / `blur(12px)` mobile) and multi-stop mist veil (`.hero-banner::after`, `0.84`–`0.88` subtle bottom translucency, boosting to `0.94` inside `@supports not`). Moved `[data-role="banner-controls"]` to be a direct clickable child of `.hero-card` (`z-index: 5`), added subtle readability halos (`text-shadow`), refined optical glass on `.hero-player`, and updated the default banner crop preset to `Full Card 2.4:1` (`js/main.js`).

## v2.16 Changelog

- **Multi-Source `Change Song` 3-Tab Selector (`index.html`, `css/style.css`, `js/music.js`):** Upgraded the existing `Change Song` popover / mobile bottom sheet with accessible ARIA tabs (`Full Songs` via Audius API, `Top Hits · 30s` via iTunes Search API with automatic `8s` JSONP fallback and full DOM/callback cleanup, and `Live Radio` via Radio Browser API with `5s` HTTPS mirror rotation across `de1`, `nl1`, `at1`), adaptive placeholders, scrollable quick mood chips (`Lofi`, `R&B`, `Ambient`, `Indie` / `OPM`, `Pop`, `R&B`, `K-Pop` / `Lofi`, `Jazz`, `R&B`, `Pop`), per-tab in-memory query cache + `AbortController`, `30s` / pulsing `LIVE` badges, and dynamic provider attribution footer.
- **Normalized Multi-Source Schema & `window.AudioStore` (`js/storage.js`):** Unified all 3 providers into `{ id, source, title, artist, artwork, duration, streamUrl, isPreview, isLive }` with namespaced IDs (`audius:`, `itunes:`, `radio:`) so `profile_liked_tracks_v1` and waveform hashing never collide. Added `window.AudioStore` with strict HTTPS URL validation (allowing `http:` only on `http:` pages), legacy payload migration, `lastSource` persistence (`profile_audio_source_v1`), and full backward compatibility with existing keys.
- **`30s preview` & `LIVE` Player Adaptations (`js/music.js`, `css/style.css`):** Synced Hero Card clear-glass bar and *Flow's note* Dark Ambient player across all 3 modes: `30s` / `30s preview` badges with accurate `loadedmetadata` preview seek bar and auto-advance; `LIVE` / `On Air` pulsing `#F43F5E` status dot, `LIVE STREAM` / `24/7` labels (zero `NaN`/`Infinity`), disabled seeking (`aria-disabled="true"`) on both progress bar & waveform, disabled Repeat-One in Live mode, fresh live-edge reload on pause → resume, and `"X stations · Live"` queue summary.

## v2.15 Changelog

- **Universal HTML5 Canvas Photo Cropper (`js/cropper.js`, `index.html`, `css/style.css`):** Added zero-dependency `window.ImageCropper.open(fileOrDataUrl, options)` returning a JPEG `File` (or `null` on cancel/`Escape`), featuring HiDPI `<canvas>` rendering, exact rotated cover-scale & rotated pan clamping (zero blank/black corners at any angle), white background fill for transparent PNG exports, non-destructive dimmed scrim (`evenodd` circle mask for avatars) + rule-of-thirds grid, `1.0x–3.0x` Zoom (pointer drag, desktop wheel, two-finger pinch, double-tap `1x ↔ 1.6x`), `-45°..+45°` Straighten angle (`±1°` snap-to-zero), `Rotate -90°/+90°`, `Flip H`, `Reset`, and automatic `URL.revokeObjectURL` cleanup.
- **Per-Section Presets, Re-Crop `Adjust` Buttons & Modal Layering (`js/main.js`, `js/profile.js`, `js/moments.js`, `js/notebook.js`):** Integrated across Hero Banner (`3.2:1`, `21:9`, `16:9`, `1200px`), Profile Avatar (`1:1` circle mask, `400px`, single preset hidden), Favorite Moments (`4:3`, `16:9`, `4:5`, `1:1`, `1000px`), and Memory Book (`3:4`, `4:5`, `1:1`, `4:3`, `900px`). Added optional `Adjust` triggers for local/same-origin previews; `#crop-modal` stacks cleanly above parent modals (`z-index: 2500`, backdrop `2495`) with a capture-phase `Escape` listener so closing the cropper preserves parent modals and typed form fields.

## v2.14 Changelog

- **Database-Ready Identity & Socials Storage Adapters (`js/storage.js`):** Added `window.ProfileStore` (`profile_identity_v1`, center square `400px × 400px` `0.82` JPEG avatar cropping via `cropSquareImageFile()`, `@handle` & `#tag` normalization capped at 5 tags / 20 chars, `QuotaExceededError` graceful warning) and `window.SocialsStore` (`profile_socials_v1`, strict `https:`/`http:`/`mailto:` URL validator blocking `javascript:`/`data:`/`vbscript:`/`file:`, 14-platform whitelist, `sortOrder` normalization & reorder API, explicit empty `[]` support).
- **Self-Service Profile, Avatar & Note Editor (`index.html`, `css/style.css`, `js/profile.js`):** Added owner-gated `[data-role="profile-controls"]` triggers (`Edit Profile` pill in `.hero-identity-bottom`, circular camera quick-edit badge on `.hero-avatar-wrap`, and subtle pencil micro-button on *Flow's note*), `#profile-modal` (desktop frosted dialog `460px` / mobile bottom sheet `88dvh` with `16px` inputs and `.dock-mobile` auto-hide), live DOM binding (Hero `<h1>`, handle, welcome badge, avatar blur-up + dynamic derived initials fallback, note heading/subtitle/bio/tags, `document.title`), 2-step inline `Reset Defaults`, and `AppLoader.trackDelayed()` integration.
- **Self-Service Socials & Links Manager (`index.html`, `css/style.css`, `js/socials.js`):** Added owner-gated `[data-role="socials-controls"]` (`Edit`/`Done` toggle, `+ Add Link` pill, `#socials-empty` state), 14 inline SVG platform icons (`stroke="currentColor"`), resting `visit ↗` links (`target="_blank" rel="noopener noreferrer"` for `http/https`), safe Edit Mode (disabled navigation, `↑`/`↓` reorder, Edit, 2-step inline Delete, dashed `+ Add Link` slot), `#social-modal` with live SVG preview and strict inline URL validation, and 7-way mutual exclusion across all modals/sheets (`games.js`, `music.js`, `notebook.js`, `theme.js`, `moments.js`, `profile.js`, `socials.js`).

## v2.13 Changelog

- **M&N CARD Breathing Aura Curtain & Non-Blocking Boot (`index.html`, `js/loader.js`):** Embedded `<style id="mn-loader-critical">` + `#mn-curtain` right after the zero-FOUC theme script so the branded **`M&N` / `M&N CARD — THE MARK OF CONNECTION`** curtain paints instantly in the visitor's active theme (`pastel-aura`, `midnight-velvet`, `matcha-cream`, or `rose-quartz`) with an optional `assets/images/mn-logo.png` hook (`data-logo-ink`), inline typographic fallback, gliding pill track, and `"Loading..."` caption. Converted Google Fonts to non-blocking load (`media="print" onload="this.media='all'"`) and configured `js/loader.js` to dismiss `#mn-curtain` immediately after `DOMContentLoaded` + first paint frame with a hard `2.5s` safety ceiling.
- **Theme-Aware Shimmers, Blur-Up Reveals & Top Progress Bar (`css/style.css`, `js/loader.js`, `js/main.js`, `js/notebook.js`, `js/moments.js`):** Added `--shimmer-base` / `--shimmer-highlight` skeleton tokens, `.is-loading` diagonal shimmers, `.media-blur-up` / `.is-loaded` transitions, cached-image zero-flash handling, `fetchpriority="high"` + `decoding="async"` on Hero banner/avatar, `loading="lazy"` on below-the-fold Moments photos, and `window.AppLoader` (`start`, `done`, `trackDelayed` `150ms` threshold for async saves/fetches) driving the fixed `2px` `#mn-top-progress` bar.
- **Audio Buffering Arc, Search Skeletons & Slow Connection Pill (`js/music.js`, `js/loader.js`, `css/style.css`):** Added `150ms`-debounced `<audio>` buffering detection toggling `.is-buffering` (rotating `var(--accent-warm)` border arc + pulsing `#F59E0B` `"Buffering..."` dot on both Hero & Flow's Note), `.is-playlist-loading` ghost shimmer on `.flow-player`, 4-row `.song-skeleton-row` search placeholders, `> 7000ms` / offline `#mn-network-pill` (`"Slow connection"` / `"Offline · Showing saved view"` + `Retry` button above `.dock-mobile`), and calm static `@media (prefers-reduced-motion: reduce)` fallbacks.

---

## v2.12 Changelog

- **Favorite Moments Edit Mode & `Add / Edit Moment` Modal (`index.html`, `css/style.css`, `js/moments.js`):** Added `[data-role="moments-controls"]` (`• Scroll paused` indicator, `Edit` / `Done` toggle pill, primary `+ Add Photo` CTA) and refactored `js/moments.js` around a reusable `renderCarousel(moments)` engine handling dynamic `N` (`0` empty state, `1` wide centered card, `N >= 2` parity-safe `40% / 80%` infinite loop). Entering Edit Mode pauses gliding, disables horizontal fade masks, renders only unique cards with `--accent-warm` borders + top-right frosted `Edit` / 2-tap `Confirm?` Trash chips + a dashed `+ Add` end slot, and exits cleanly back into seamless auto-scroll (`Done` or `Escape`). Added theme-aware `#moment-modal` (centered desktop glass dialog / mobile bottom sheet coordinating with sibling sheets & `.dock-mobile`) supporting photo preview/replace/picker, 40-char caption input, 6 reaction emoji toggles (`❤️`, `😄`, `👍`, `✨`, `🔥`, `☕`), inline 2-step `Remove`, and `"Saving..."` busy state.
- **Database-Ready `window.MomentsStore` (`js/storage.js`):** Added `MomentsStore` (`initDefaults`, `getAll`, `add`, `update`, `remove`, `resetDefaults`) persisted under `profile_moments_v1` with `<canvas>` compression (`1000px`, `0.80` JPEG), quota/corruption fallbacks, and future Supabase `moments` table migration notes.

---

## v2.11 Changelog

- **Multi-Theme System & Zero-FOUC Hydration (`index.html`, `css/style.css`, `js/storage.js`, `js/theme.js`):** Added 4 complete CSS custom-property palettes (`pastel-aura` default, `midnight-velvet` WCAG AA Dark Mode, `matcha-cream` Cozy Cafe, and `rose-quartz` Dreamy Blush) driving `body::before` aura meshes, card backgrounds, Hero fade targets (`#FFFFFF` / `#18181F` / `#FDFCF8` / `#FFFCFD`), adaptive crystal-clear / dark-translucent Liquid Glass `NOW PLAYING` bar, Notebook stage gradients, Game ID pills, popovers/modals, and `html.is-theme-switching` temporary `0.25s` transitions (suppressed under `prefers-reduced-motion: reduce`). Embedded a synchronous inline `<head>` script reading `profile_theme_v1` before CSS paint for zero white flash on reload, backed by `window.ThemeStore` (`get()`, `save(themeId)` -> `profiles.theme_id` migration hook).
- **Floating Dock Theme Orb & Coordinated Picker (`js/floating-dock.js`, `js/theme.js`, `js/games.js`, `js/music.js`, `js/notebook.js`):** Appended a subtle hairline divider + live dual-tone Theme Orb trigger (`[data-role="theme-trigger"]`) to both the desktop spring dock (with `"Themes"` tooltip) and the slim 5-tab mobile bottom pill (`40px` visual / `44px` tap area fitting `360px` with `0px` overflow), opening a `2×2` desktop popover / mobile bottom sheet (`#theme-picker-dialog`) that auto-coordinates with `Change Song`, `Add Game`, and `Add Photo`.

---

## v2.10 Changelog

- **Favorite Moments Infinite Auto-Scroll Carousel (`index.html`, `css/style.css`, `js/moments.js`):** Replaced `#moments`'s static desktop 3-column grid and mobile snap row with a pure-Vanilla infinite auto-scroll editorial gallery featuring `.moments-viewport` (soft horizontal edge-fade `mask-image`, grab/grabbing cursor, `touch-action: pan-y`) and `.moments-track` (`300px` height / `14px` gap desktop; `220px` height / `10px` gap mobile) with alternating `.moment-card--narrow` (`40%` desktop, `44%` / `min-width: 156px` mobile) and `.moment-card--wide` (`80%` desktop, `82%` mobile) white rounded cards.
- **Parity-Safe Loop, Interaction & Accessibility (`js/moments.js`):** Built `js/moments.js` with odd/even parity cloning (`2 × N` cycle for odd card counts so `narrow -> wide` alternates cleanly across the wrap seam, additional off-screen clones marked `aria-hidden="true"` and inner buttons `tabindex="-1"`), `ResizeObserver` sub-pixel `loopWidth` recalculation, `100ms` delayed `requestAnimationFrame` glide (`~60px/sec` desktop, `~44px/sec` mobile, clamped `dt <= 50ms`), pause triggers on fine-pointer hover (`stopOnMouseEnter`), keyboard focus, `IntersectionObserver` off-screen detection, `document.hidden`, and `prefers-reduced-motion: reduce`, plus vertical-scroll-safe pointer drag/swipe (`500ms` resume delay) and synced reaction pill bounce across cloned items sharing `data-moment-id`.

---

## v2.9 Changelog

- **Interactive 3D Flipping Memory Book (`index.html`, `css/style.css`, `js/storage.js`, `js/notebook.js`):** Replaced the static Row 2 `Selfie` card with `#memory-book` (`.memory-book-card`) in a balanced `1.15fr : 1fr` desktop Bento split (`>= 1024px`, 1-column stack `< 1024px`), featuring a serif italic header + live `X Pages` counter + `+ Add Photo` pill, a matte soft-slate `.notebook-stage`, a `perspective: 1500px` 3D book assembly (`.notebook-3d`) with matte charcoal cover (`#222226`), dual-sided flippable `.notebook-sheet` leaves (`rotateY(-180deg)` with spine creases, dynamic `z-index` layering, and up to 3 peeking stack offsets), click/swipe/keyboard (`ArrowLeft`/`ArrowRight`/`Escape`) navigation, 4 circular stage actions (Cover toggle, Prev, Next, `+` Add Photo), bottom caption row preserving `"you so pretty cute! ✨"`, and `@media (prefers-reduced-motion: reduce)` opacity crossfade fallback.
- **Database-Ready `window.NotebookStore` & Upload Sheet (`js/storage.js`, `js/notebook.js`):** Added `NotebookStore` (`getPages()`, `addPage(file, caption)`, `deletePage(id)`, `resetDefaults()`) backed by `profile_memory_book_v1` with 3 pre-seeded pages, offscreen `<canvas>` compression (`900px`, `0.80` JPEG), quota/corruption fallbacks, an Add Photo popover/mobile bottom sheet coordinating with `ProfileDock` and sibling dialogs, auto-flip to newly uploaded pages, and user-page delete controls.

---

## v2.8 Changelog

- **Thumb-First Compact Bento Mobile Layout (`css/style.css`):** Standardized mobile page rhythm (`14px 12px calc(96px + env(safe-area-inset-bottom))`, `14px` vertical card gaps, `20px` card radius), added `isolation: isolate; transform: translateZ(0);` corner-clipping protection on `.flow-player`, switched mobile `.flow-player` (`<= 767px`) to a compact horizontal header (`68px × 68px` left cover + right status/Heart/`Change`/title/artist, `32`-bar waveform, 6-control playback row with synced Mute button, hidden volume slider, and `46px × 46px` `"Up next"` strip), converted `#socials` on `< 768px` to a `2 × 3` Bento tile grid (`min-height: 66px`), and adjusted `#moments` mobile peek cards to `74%` width.
- **Game IDs Safe `Edit` Mode & 2-Line Mobile Meta (`index.html`, `css/style.css`, `js/games.js`):** Added an `Edit` / `Done` toggle button beside `+ Add Game` hiding per-row Delete buttons until edit mode is active (auto-exiting when `+ Add Game` opens), and replaced the literal `•` separator between IGN and ID with a tidy light `#F5F3EF` tabular-numeral ID pill.
- **Centered 1-Tap Mobile Bottom Glass Tab Pill (`js/floating-dock.js`, `css/style.css`):** Replaced the mobile bottom-right hamburger toggle/stack with a centered translucent 5-icon glass tab pill (`Home`, `Music`, `Socials`, `Moments`, `Games` — `44px × 44px` tap targets) powered by `IntersectionObserver` scroll-spy (`aria-current="location"`) and automatic `.dock-hidden` dismissal while `Add Game` or `Change Song` bottom sheets are open, leaving the desktop 6-icon spring Floating Dock (`>= 768px`) untouched.

---

## v2.7 Changelog

- **Dark Ambient Obsidian Glass Player (`index.html`, `css/style.css`, `js/music.js`):** Upgraded the *Flow's note* (`#about`) music widget to `.flow-player` (`rgba(18, 18, 22, 0.92)`, `1px solid rgba(255, 255, 255, 0.14)`, `border-radius: 22px`), featuring double-buffered album-cover ambient glow crossfade (`.flow-player__glow-a` / `.flow-player__glow-b` + `blur(24px)` scrim, warm radial fallback on missing art) and crossfading square artwork (`168px` desktop, centered `min(220px, 68%)` mobile) while keeping the Hero Card `NOW PLAYING` bar crystal-clear glass (`v2.6`) 100% synced.
- **Deterministic Interactive Waveform, Transport & Volume Slider:** Added a deterministic 44-bar (`32` visible on `< 400px`) vertical-bar waveform scrubber (`role="slider"`, pointer-drag + arrow-key ±5s seek, elapsed `0:42` / negative remaining `-2:18` timers), utility status dot (`#22C55E` / `#F59E0B` / muted) + Heart/Like toggle (`profile_liked_tracks_v1`), Shuffle & 3-state Repeat (`off` -> `all` -> `one`) transport controls around a `48px` white Play/Pause circle, and a `--vol-pct` volume slider (`profile_audio_volume_v1`) synced bi-directionally with the Hero Card Mute toggle (`profile_audio_muted_v1`).
- **Sliding `"Up next"` Thumbnail Queue & Mobile Layout:** Added a dynamic `"Up next"` queue summary + horizontal thumbnail strip with a sliding glass selection lens (`.flow-queue__lens`, hover-preview on fine pointers, horizontal snap scroll on `< 768px`, and live search-track insertion), plus `@media (prefers-reduced-motion: reduce)` transition guards.

---

## v2.6 Changelog

- **Full-Width Fade Banner Hero Layout (`index.html`, `css/style.css`):** Replaced the 2-column Hero Card split with a full-width top fade banner (`.hero-banner`, `240px` desktop / `172px` mobile / `160px` `<= 380px`, `.hero-banner::after` multi-stop fade into white) overlapping a middle `.hero-profile-row` featuring left identity (`Aeri / AugustFlow`, `@augustflow`, welcome pill, and DB-ready `[data-stat]` counts: `83` Following, `11` Followers, `6` Likes) paired with a right circular white-ringed avatar (`132px` desktop, `84px` mobile, `76px` `<= 380px`).
- **Crystal-Clear Liquid Glass `NOW PLAYING` Bar & Translucent Card Backdrop:** Gave `.hero-card` a vertical white-to-translucent gradient (`rgba(255, 255, 255, 0.96)` -> `0.48`) with `backdrop-filter: blur(14px)` so the `body::before` pastel aura glows visibly through the bottom colorless `.hero-player` capsule (`backdrop-filter: blur(16px) saturate(165%)`, diagonal specular `::before` sheen, optical rim highlights, glossy dark charcoal Play/Pause circle, warm bronze `#8C5E44` / `#C79A7B–#9A6B52` accents, and `@supports not` high-readability fallback).
- **Clear-Glass Banner Controls & 2-Row Mobile Glass Player:** Styled `[data-role="banner-controls"]` (`Change Banner` pill + conditional `Reset` circle) with clear-glass gradients, white text shadows for light/dark banner legibility, and `44px × 44px` mobile hit targets; refactored `.hero-player` on `< 768px` into a `22px`-radius 2-row compact stack (`Play + Meta + Mute` on Row 1, full-width `Seek + Timer + Equalizer` on Row 2) with `0px` horizontal overflow from `360px` upward.

---

## v2.4 Changelog

- **Decoupled Async Hero Banner Storage Adapter (`js/storage.js`):** Added `window.BannerStore` exposing `get()`, `save(file)`, and `remove()` using a database-mirroring `{ url, source, updatedAt }` record persisted in `profile_custom_banner_v1`, with MIME validation (`image/jpeg`, `image/png`, `image/webp`), offscreen `<canvas>` downscaling/compression (max width `1200px`, JPEG quality `0.82`), and graceful `QuotaExceededError` / corrupted-JSON recovery.
- **Hero Banner Layering & Frosted Upload/Reset Controls (`index.html`, `css/style.css`, `js/main.js`):** Added `.hero-banner__img` layering, a bottom gradient scrim (`linear-gradient(to top, rgba(0, 0, 0, 0.2), transparent 55%)`) for `Now Playing` contrast, and top-right frosted controls (`[data-role="banner-controls"]`) featuring a `"Change Banner"` pill with `"Saving..."` (`aria-busy="true"`) latency support and a conditional circular `Reset` icon button.
- **Future Database Schema & Migration Blueprint:** Documented target relational tables (`profiles`, `game_accounts`, `audio_preferences`), single-file adapter swap strategy in `js/storage.js`, and owner-auth gating for `[data-role="banner-controls"]`.

---

## v2.3 Changelog

- **Synced Audius Online Music Engine (`js/music.js`):** Replaced the simulated playlist in `js/main.js` with a dedicated Vanilla HTML5 `<audio>` engine backed by the keyless Audius Public REST API (`https://api.audius.co/v1`, `app_name=profile_hub`), auto-loading the top 6 `lofi rnb` tracks, streaming full-length tracks, and keeping the Hero `Now Playing` card and `Flow's note` mini-player synchronized (Play/Pause, Prev/Next, real `currentTime / duration`, clickable/keyboard seek, album artwork with gradient fallback, and `"Playing" / "Paused" / "Muted"` status).
- **Visitor `Change Song` Search Popover / Bottom Sheet:** Added a `Change` pill button in `Flow's note` opening an elevated `20px`-radius popover on desktop (`>= 768px`) and a slide-up bottom sheet on mobile (`< 768px`) with debounced (`350ms`) Audius search (top 5 results), active track equalizer highlight, `localStorage` persistence (`profile_selected_track_v1`), and offline/error retry handling (`"Unable to load online tracks right now"`).
- **Synced Volume Toggle / Mute Buttons:** Added matching inline speaker/muted-slash toggle buttons (`aria-pressed`, `aria-label`, `0.85` unmuted volume, `44px × 44px` mobile touch target) to both the Hero `Now Playing` bar and `Flow's note` mini-player, pausing equalizer animation when muted and persisting state under `profile_audio_muted_v1`.

---

## v2.1 Changelog

- **Removed "Get in Touch" Card & Contact Dock Link:** Completely removed the email contact card, email compose/copy controls, duplicate quick social pills, and the Contact navigation item from `DOCK_ITEMS`, `<noscript>` fallback, HTML, CSS, and JS.
- **Equal-Height Row 2 (`Flow's note` + `Selfie`):** Converted Row 2 into a balanced 2-column Bento split (`1.38fr` / `1fr` on `>= 1024px`, `align-items: stretch`) where `Flow's note` distributes spacing via flex column (`justify-content: space-between`) and the `Selfie — GRWM look` card matches its exact top and bottom edges (`min-height: 280px`, `object-position: center 20%`), stacking cleanly into 1 column below `1024px` with `aspect-ratio` guards (`4/3` tablet, `4/5` mobile).
- **Promoted `My Socials & Links` to Full-Width Row 3 (3×2 Grid):** Moved `My Socials & Links` into its own full-width Bento card (`padding: 24px`) with a responsive `3 × 2` grid on desktop (`>= 1024px`), `2 × 3` on tablet (`640px–1023px`), and `1` column on mobile (`< 640px`), shifting `Favorite Moments` to Row 4 and `Game IDs & Accounts` to Row 5.
- **Symmetrical 6-Item Floating Dock & Shared Toast Helper:** Set `DOCK_ITEMS` to the exact 6 items (`Home`, `About`, `Socials`, `Moments`, `Games`, `Instagram`), added `width: fit-content` with symmetric horizontal padding on `.dock-desktop`, and retained the shared `showToast()` (and `copyText()`) helpers in `js/main.js` exclusively for `js/games.js` (`Copy ID` feedback).

---

## v2.0 Changelog

- **Removed Top Navbar:** Eliminated any top navigation bar so the page opens with generous top whitespace above the Hero Card; the fixed **Vanilla JS Floating Dock** at the bottom is now the sole primary navigation.
- **Added Favorite Moments 3-Card Grid (`#moments`):** Promoted into a full-width Row 3 card featuring 3 equal-width rounded photo cards side-by-side on desktop (1-column stack on mobile), bottom-right reaction emoji pills (`❤️`, `😄`, `👍`) with subtle click bounce feedback, and centered captions.
- **Added Interactive Game IDs & Accounts (`#games`):** Introduced Row 4 with 3 pre-seeded defaults (`Mobile Legends (ML)`, `Call of Duty (COD)`, `Rules of Survival (RoS)`), one-click `Copy ID` (`✓ Copied` 2s green state), Add Game Popover/Modal (`js/games.js`), user-added delete actions, `localStorage` persistence (`profile_game_accounts_v1`), and strict `textContent` XSS protection.
- **Finalized Floating Dock & Consolidated CSS:** Added `Games` (`#games`) to `DOCK_ITEMS` in `js/floating-dock.js`, consolidated all page and dock styles into `css/style.css`, and standardized the container at `max-width: 1040px`.

---

## 1. Project Mission, Constraints & Benchmarks

### High-Level Purpose
Deliver a warm, fast, zero-dependency personal profile, social links hub, lifestyle moments showcase, and interactive game IDs directory (*"Tambayan ng Social Links"*) structured around the v2.1 *"Clean White with Soft Shadows"* 5-row Bento Grid architecture in [design.md](./design.md).

### Core Architectural Constraints
- **Zero Dependencies & Zero Cost:** Pure Vanilla HTML5, CSS3, and ES6+ JS only. No npm packages, no runtime libraries, no external icon CDN requests, and no build step.
- **Navigation Rule:** No top navigation bar. The page starts directly with generous top whitespace above the Hero Card, and the fixed **Vanilla JS Floating Dock** at the bottom serves as the sole primary navigation.
- **Accessibility & Performance:** Semantic HTML5 landmarks (`<main>`, `<section>`, `<article>`, `<nav>`, `<footer>`), WCAG 2.1 AA contrast (`>= 4.5:1`), descriptive `aria-label` attributes on icon buttons, full keyboard navigation (`:focus-visible`, `Escape` dismissal for popovers/modals/menus), and `@media (prefers-reduced-motion: reduce)` support.

### Quality Benchmarks

| Category | Target Benchmark | Verification Method |
| :--- | :--- | :--- |
| **Load Performance** | Initial load `< 1s` on standard broadband / 4G; minimal critical-path assets | DevTools Network waterfall & Lighthouse Performance |
| **Accessibility** | WCAG 2.1 AA contrast (`>= 4.5:1` text, `>= 3:1` UI), full keyboard operability | Lighthouse Accessibility (`>= 95`), manual Tab/`Escape`/Enter pass |
| **Responsiveness** | Zero horizontal overflow from `360px` mobile to `768px` tablet and `1024px+` desktop | Viewport audit (`scrollWidth <= innerWidth`) |
| **Visual Stability** | `CLS = 0` via explicit HTML `width`/`height` and CSS `aspect-ratio` frames | Lighthouse CLS & throttled network test |
| **Security & Persistence** | Zero XSS injection vectors in user-added Game IDs; resilient `localStorage` parsing | Script-tag injection & corrupted JSON storage tests |

---

## 2. File & Folder Structure

```text
├── index.html
├── plan.md
├── design.md
├── css/
│   └── style.css
├── js/
│   ├── storage.js
│   ├── main.js
│   ├── music.js
│   ├── floating-dock.js
│   └── games.js
└── assets/
    └── images/
```

### File Ownership & Boundaries
- **`index.html`**: Single semantic HTML5 entry point containing SEO/Open Graph meta tags, font preconnect hints, inline SVG favicon, the 5-row Bento architecture (`#home`, `#about` + `#memory-book`, `#socials`, `#moments`, `#games`), minimal `<footer>`, `<nav id="floating-dock" aria-label="Primary Navigation">` mount with `<noscript>` baseline, accessible toast region (`role="status"`, `aria-live="polite"`), and `defer`-loaded scripts (`storage.js`, `main.js`, `music.js`, `notebook.js`, `games.js`, `floating-dock.js`, plus `moments.js` linked before `</body>`). All UI/brand icons are embedded cleanly as inline `<svg aria-hidden="true">` elements.
- **`plan.md`**: Implementation roadmap, file boundaries, future database migration blueprint, phase checklists, and verification test matrix (this document).
- **`design.md`**: Visual design system (`:root` tokens, contrast table, typography scale, 5-row responsive wireframe, component specs, and reduced-motion safeguards).
- **`css/style.css`**: Consolidated mobile-first CSS3 stylesheet implementing all v2.4 `:root` tokens from `design.md`, pastel mesh aura backdrop (`body::before`), translucent card surfaces (`rgba(255, 255, 255, 0.92)`), Hero Banner scrim & frosted `[data-role="banner-controls"]`, 5-row Bento layouts (`360px`, `768px`, `1024px`, `max-width: 1040px`), `Change Song` popover/bottom sheet, Volume Toggle / Mute states, `110px` bottom clearance for the dock, Game ID rows, Add Game Popover/Modal, Floating Dock styles, and `@media (prefers-reduced-motion: reduce)`.
- **`js/storage.js`**: Database-ready async `window.BannerStore` (`get()`, `save(file)`, `remove()` under `profile_custom_banner_v1`, `<= 1200px`, `0.82` JPEG) and `window.NotebookStore` (`getPages()`, `addPage(file, caption)`, `deletePage(id)`, `resetDefaults()` under `profile_memory_book_v1`, `<= 900px`, `0.80` JPEG) sharing MIME checks, `<canvas>` compression, and quota/corrupted-JSON fallbacks.
- **`js/notebook.js`**: Coordinates the interactive 3D Memory Book (`#memory-book`)—builds the matte charcoal cover and double-sided photo/memo leaves, drives `rotateY(-180deg)` flips, dynamic `z-index` stacking, `max 3` peeking offsets, click/pointer-swipe/keyboard navigation, `aria-live` page announcements, and the `#add-photo-dialog` popover/bottom sheet strictly via `window.NotebookStore` and `.textContent`.
- **`js/main.js`**: Coordinates broken-image fallbacks (`.is-broken`), Favorite Moments reaction pill click-bounce feedback, decoupled Hero Banner upload/reset UI (via `window.BannerStore` only — never reading `localStorage` directly), and the shared `showToast()` / `copyText()` helpers reused by `js/games.js` and `js/music.js`.
- **`js/music.js`**: Single shared HTML5 `<audio>` engine powered by the Audius Public REST API (`https://api.audius.co/v1`, `app_name=profile_hub`), synchronizing the crystal-clear Hero `Now Playing` bar and Flow's Note Dark Ambient Glass player (`.flow-player`: double-buffered blurred artwork glow & cover crossfades, deterministic 44-bar interactive waveform scrubber with elapsed/negative-remaining timers, Shuffle/Prev/Play/Next/Repeat, Like toggle persisted in `profile_liked_tracks_v1`, bi-directional Volume slider + Mute persisted in `profile_audio_volume_v1` / `profile_audio_muted_v1`, `"Up next"` sliding-lens queue strip, selected track persisted in `profile_selected_track_v1`, debounced `Change Song` search popover/bottom sheet, and offline retry state).
- **`js/floating-dock.js`**: Data-driven sole primary navigation controller rendering the 6-item desktop macOS spring-magnification pill (`Home`, `About`, `Socials`, `Moments`, `Games`, `Instagram` on `>= 768px`, `40px -> 80px`, `rAF` auto-pause) and the slim centered 5-icon 1-tap mobile bottom glass tab pill (`Home`, `Music`, `Socials`, `Moments`, `Games` on `< 768px`) with `IntersectionObserver` scroll-spy (`aria-current="location"`) and `.dock-hidden` coordination when mobile bottom sheets open.
- **`js/games.js`**: Dedicated module managing the **Game IDs & Accounts** directory—pre-seeded defaults (ML, COD, RoS), `localStorage` persistence under `profile_game_accounts_v1`, safe `Edit` / `Done` toggle gating row deletion, tidy IGN + `#F5F3EF` tabular-numeral ID pill rendering (zero `•` separator), Add Game Popover (desktop) / Modal (mobile) open/close/focus-return lifecycle, strict input validation, XSS-safe DOM creation (`textContent` only), and `Copy ID` -> 2-second `✓ Copied` feedback.
- **`js/moments.js`**: Pure-Vanilla infinite auto-scroll carousel engine for **Favorite Moments (`#moments`)** with parity-safe `40% / 80%` (`44% / 82%` mobile) loop cloning, `100ms` delayed `requestAnimationFrame` glide (`dt <= 50ms`), `ResizeObserver` sub-pixel loop measurement, fine-pointer hover / `focusin` / off-screen / hidden-tab / reduced-motion pauses, vertical-scroll-safe pointer drag with `500ms` auto-resume, and delegated `data-moment-id` reaction bounce sync.

---

## 3. Section-by-Section Functional Scope

1. **Row 1 — Full-Width Hero Card (`#home`):**
   - **Top Full-Width Fade Banner:** Wide aesthetic cover banner (`hero-banner.jpg`, `240px` desktop / `172px` mobile / `160px` `<= 380px`) with multi-stop white fade scrim (`.hero-banner::after`), soft beige gradient fallback on error, and top-right clear-glass `[data-role="banner-controls"]` (`Change Banner` + conditional `Reset`).
   - **Middle Profile Header Row (`.hero-profile-row`):** Overlaps the fade zone (`-72px` desktop / `-48px` mobile) with left identity (`<h1>` `Aeri / AugustFlow`, `@augustflow`, `✨ Welcome to my corner` pill, and DB-ready `[data-stat]` row: `83` Following, `11` Followers, `6` Likes) and right circular white-ringed avatar (`132px` desktop / `84px` mobile / `76px` `<= 380px`, `profile.jpg` + `"AF"` initials fallback).
   - **Bottom Crystal-Clear Liquid Glass `NOW PLAYING` Bar (`.hero-player`):** Colorless translucent glass capsule over the translucent lower Hero Card (`rgba(255, 255, 255, 0.48)` letting the `body::before` pastel aura shine through), glossy dark charcoal Play/Pause toggle, live Audius track/progress/timer/equalizer/Mute sync, and 2-row compact layout on `< 768px`.
2. **Row 2 — Equal-Height 2-Column Split (`1.15fr` Left / `1fr` Right on `>= 1024px`):**
   - **Left — "Flow's note" (`#about`):** Expressive `'Playfair Display'` serif heading, subtitle (`welcome to my digital tambayan.`), wrap-safe vibe tags (`#music`, `#stargirl`, `#cozy vibes`), short copy (`cozy playlists, late-night games, and daily snaps.`), and Dark Ambient Obsidian Glass music player (`.flow-player` with double-buffered ambient glow, crossfading album art, Like + `Change` header, deterministic 44-bar waveform scrubber, Shuffle/Prev/Play/Next/Repeat, Volume slider synced with Hero "Now Playing", and `"Up next"` sliding-lens thumbnail queue) arranged with `justify-content: space-between; height: 100%;`.
   - **Right — Interactive 3D Memory Book (`#memory-book`):** Clean white Bento card with serif italic `Memory Book` header, live `X Pages` badge, `+ Add Photo` pill, matte soft-slate `.notebook-stage`, `perspective: 1500px` 3D book (matte charcoal hard cover `#222226` + 3 pre-seeded leaves starting with `Selfie — GRWM look` + user-uploaded photos via `window.NotebookStore`), 4 circular stage controls (Cover/Prev/Next/`+`), and bottom `.memory-book-footer` (`Interactive Notebook • Flip to browse` + `"you so pretty cute! ✨"` pill).
3. **Row 3 — Full-Width "My Socials & Links" Card (`#socials`):**
   - Dedicated full-width Bento card (`padding: 24px`) displaying a responsive grid (`3 × 2` desktop `>= 1024px`, `2 × 3` tablet `768px–1023px`, and compact `2 × 3` Bento tiles on mobile `< 768px`) of 6 clean mini-cards (`Instagram`, `Pinterest`, `TikTok`, `Twitter/X`, `Spotify`, `GitHub`) with inline brand SVGs, handles (`@delmiesun`, `@anlusher`, `@tiktok`, `@twitter/X`, `@spotify.com`, `@github.com`), `target="_blank" rel="noopener noreferrer"`, and `visit ↗` hover micro-interaction.
4. **Row 4 — Full-Width "Favorite Moments" Card (`#moments`):**
   - Serif heading (`Favorite Moments`) + subtitle (`Enjoy moments with besties • melt camera`).
   - Infinite auto-scrolling editorial carousel (`.moments-viewport` / `.moments-track`) with alternating narrow (`40%` desktop, `44%` / `min-width: 156px` mobile) and wide (`80%` desktop, `82%` mobile) white rounded photo cards (`300px` desktop height, `220px` mobile height): `cafe catch-ups` (`❤️`), `golden hour walk` (`😄`), `late-night vinyl` (`👍`), synced reaction bounce across clones, pause on hover/focus/off-screen/reduced-motion, and drag/swipe with `500ms` auto-resume.
5. **Row 5 — Full-Width "Game IDs & Accounts" Card (`#games`):**
   - Header with title (`Game IDs & Accounts`), subtitle (`Tap to copy ID or add your game`), subtle `Edit` / `Done` toggle pill, and top-right charcoal `+ Add Game` pill (`#1F1F1F`).
   - Account list rows showing deterministic auto-colored badge/icon, Game Name, Account Name (IGN) + `#F5F3EF` tabular-numeral ID Number pill, `Copy ID` button (2s green `✓ Copied` pill state), and conditional delete button revealed only in `Edit` mode.
   - Elevated Add Game Popover (desktop) / Modal (mobile) with 3 validated inputs (`Game Name`, `Account Name`, `ID Number`), full-width charcoal `+ Save Game` CTA, and Close (`×` / `Escape` / outside click) controls.
   - Pre-seeded with `Mobile Legends (ML)`, `Call of Duty (COD)`, and `Rules of Survival (RoS)` on first visit; persisted via `localStorage` (`profile_game_accounts_v1`) with strict `textContent` rendering.
6. **Footer & Sole Primary Navigation — Vanilla JS Floating Dock (`#floating-dock`):**
   - Minimal footer (`I'M YOURS | AUGUSTFLOW`, `Made with love • @delmiesun`, small social icons) protected by `padding-bottom: 110px` desktop / `calc(96px + env(safe-area-inset-bottom))` mobile clearance.
   - Desktop (`>= 768px`) renders the 6-item `DOCK_ITEMS` bottom-center translucent spring-magnification pill (`Home`, `About`, `Socials`, `Moments`, `Games`, `Instagram`); mobile (`< 768px`) renders the slim centered 5-icon 1-tap glass tab pill (`Home`, `Music`, `Socials`, `Moments`, `Games`) with `IntersectionObserver` scroll-spy and automatic `.dock-hidden` suppression while mobile bottom sheets are open.

---

## 4. Implementation Phases & Checklists

### Phase 1: Semantic HTML5 & Asset Structure
- [ ] Align folder structure with Section 2 (`index.html`, `css/style.css`, `js/main.js`, `js/floating-dock.js`, `js/games.js`, `assets/images/`).
- [ ] Ensure **no top navbar** exists in `index.html`; open `<main>` directly with generous top clearance above `#home`.
- [ ] Structure the 5-row Bento layout in `index.html`: Row 1 (`#home`), Row 2 (`#about` + Selfie), Row 3 (`#socials` 3×2 grid), Row 4 (`#moments` 3-card grid with interactive reaction `<button>` pills), Row 5 (`#games` container + `#add-game-dialog` form), `<footer>`, `<nav id="floating-dock">` (`<noscript>` fallback), and `#toast` live region, with zero contact/email elements.
- [ ] Embed all UI/brand SVGs inline (`aria-hidden="true"`) with descriptive `aria-label` values on icon-only controls and external links.
- [ ] Set explicit `width` and `height` attributes on every `<img>` plus `data-initials="AF"` / `.has-fallback` wrappers.

### Phase 2: Consolidated CSS3 Design System (`css/style.css`)
- [ ] Define all v2.1 `:root` tokens from [design.md](./design.md) (`--bg-page`, `--bg-card: rgba(255, 255, 255, 0.92)`, `--bg-subtle`, `--bg-pill`, `--text-main`, `--text-muted`, `--accent-warm`, `--accent-dark`, `--success-bg`, `--success-text`, `--border-subtle`, `--shadow-soft`, `--shadow-hover`, `--radius-*`, font stacks, `max-width: 1040px`) plus the pastel mesh aura gradient (`body::before`).
- [ ] Implement mobile-first responsive rules (`360px` base -> `640px` -> `768px` dock switch -> `1024px` desktop Bento grid) with `min-width: 0`, `overflow-wrap: anywhere`, `font-variant-numeric: tabular-nums` on Game IDs & timers, equal-height Row 2 (`1.38fr` / `1fr`), responsive `#socials` (`3×2` / `2×3` / `1` col), and `padding-bottom: 110px`.
- [ ] Style Row 4 **Favorite Moments** (1-column stack `< 768px`, 3 equal columns `>= 768px`) and reaction bounce keyframes (`reactionPop`).
- [ ] Style Row 5 **Game IDs & Accounts** rows, auto-colored badges, `Copy ID` / green `✓ Copied` transition, delete button, and elevated **Add Game** desktop popover (`box-shadow: 0 12px 36px rgba(0,0,0,0.1)`) / mobile modal sheet.
- [ ] Consolidate **Floating Dock** desktop bar (`width: fit-content`, symmetric padding), tooltips, mobile FAB stack, and `@media (prefers-reduced-motion: reduce)` overrides into `css/style.css`.

### Phase 3: Modular Vanilla ES6+ JavaScript
- [ ] **`js/main.js`:**
  - Broken-image `.is-broken` detection on load & `error`.
  - Favorite Moments reaction pill click bounce animation toggle.
  - Shared `showToast()` (`2500ms` auto-dismiss with debounce) & `copyText()` clipboard helpers exposed on `window.ProfileUI` for `js/games.js` and `js/music.js` (zero email-copy code).
- [ ] **`js/music.js`:**
  - Single shared `new Audio()` engine backed by `https://api.audius.co/v1` (`app_name=profile_hub`), fetching top 6 `lofi rnb` tracks on load and debounced (`350ms`) top 5 search results.
  - Synchronized Hero "Now Playing" & Flow's Note mini-player state (Play/Pause, Prev/Next, real `currentTime / duration`, clickable/keyboard seek, dynamic album artwork + gradient fallback, `"Playing" / "Paused" / "Muted"` status, and equalizer animation).
  - Synced Volume Toggle / Mute buttons (`profile_audio_muted_v1`) and `Change Song` popover/bottom sheet (`profile_selected_track_v1`) with strict `textContent` rendering, `Escape`/outside-click dismissal, and offline retry UI.
- [ ] **`js/games.js`:**
  - Initialize `profile_game_accounts_v1` in `localStorage` with 3 pre-seeded defaults (`Mobile Legends (ML)`, `Call of Duty (COD)`, `Rules of Survival (RoS)`), recovering gracefully if storage is corrupted or unavailable.
  - Render rows strictly via `document.createElement()` + `.textContent` (zero `innerHTML` on user data) with deterministic badge colors/initials.
  - Handle `Copy ID` (clipboard + fallback) -> `✓ Copied` (`2000ms` green pill state, timer-safe on repeat clicks) and user-added entry deletion.
  - Manage Add Game Popover/Modal validation, `Escape` / outside-click dismissal, and focus restoration to `+ Add Game`.
- [ ] **`js/floating-dock.js`:**
  - Render exact 6 `DOCK_ITEMS` (`Home`, `About`, `Socials`, `Moments`, `Games`, `Instagram`) with inline SVGs.
  - Drive desktop `rAF` spring physics (`40px -> 80px`, `20px -> 40px`) with idle pause, mobile `50ms` staggered menu, `Escape`/outside-click close, and `768px` resize cleanup.

### Phase 4: Media, Accessibility & Cross-Browser Verification
- [ ] Compress images under `assets/images/` (explicit intrinsic dimensions matching markup to achieve `CLS = 0`).
- [ ] Run automated/manual test suite across `360px`, `768px`, `1024px`, and `1440px` viewports.
- [ ] Execute Lighthouse Accessibility (`>= 95`), keyboard-only navigation (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`), and WCAG 2.1 AA contrast audit.

### Phase 5: GitHub Pages Deployment
- [ ] Verify all asset paths are relative (`css/style.css`, `js/main.js`, `js/floating-dock.js`, `js/games.js`, `assets/images/...`) with exact Linux-safe filename casing.
- [ ] Confirm `.nojekyll` exists in the repository root and deploy via GitHub Pages (`main` / `/(root)`).
- [ ] Smoke-test live HTTPS site for `< 1s` load, clipboard copy, `localStorage` persistence, and zero console errors.

---

## 5. Verification & Test Cases

### 1. Happy Path Scenarios
1. **Game IDs Persistence & Copy Feedback:**
   - First load pre-populates 3 default games (`Mobile Legends (ML)`, `Call of Duty (COD)`, `Rules of Survival (RoS)`).
   - Click `+ Add Game`, enter `Game Name: "Valorant"`, `Account Name: "Aeri#PH"`, `ID Number: "904218"`, and click `+ Save Game`.
   - Confirm the new card appears immediately with an auto-colored badge, tabular-numeral ID, and delete button, and the popover closes returning focus to `+ Add Game`.
   - Reload the browser (`F5`): confirm `"Valorant"` persists via `localStorage` key `profile_game_accounts_v1`.
   - Click `Copy ID` on any game card: confirm the ID copies to clipboard and the button transitions to the soft green `✓ Copied` pill (`#EBF7EE` / `#1E7E34`) for `2s` before reverting cleanly.
   - Click delete on the user-added `"Valorant"` entry and reload: confirm deletion persists cleanly.
2. **Floating Dock Navigation & Magnification:**
   - Confirm NO top navbar renders and generous top whitespace appears above `#home`.
   - On desktop (`>= 768px`), sweep pointer across the exact 6 dock icons (`Home`, `About`, `Socials`, `Moments`, `Games`, `Instagram`): confirm symmetric horizontal pill padding (`width: fit-content`), smooth `rAF` spring scaling (`40px -> 80px`), centered tooltip reveal, `rAF` pause after pointer exit, zero mail/envelope icon, and smooth scroll to all 5 sections (`#home`, `#about`, `#socials`, `#moments`, `#games`).
   - On mobile (`< 768px`), tap the bottom-right `48px` toggle button: confirm staggered `50ms` upward stack opens with 6 links and auto-closes on link click, outside click, or `Escape`.
3. **Row 2 Equal-Height Split, Row 3 Socials 3×2, Online Audio Sync, Mute & Search:**
   - At `1440px` desktop, verify `Flow's note` and the `Selfie — GRWM look` card share identical top and bottom edges with zero hollow gaps, and `My Socials & Links` renders a balanced 3×2 grid.
   - Click Play on Hero "Now Playing" or Flow's Note mini-player: confirm real Audius audio plays, timestamps advance in `tabular-nums`, Prev/Next cycles tracks, and both widgets stay 100% synchronized.
   - Click the Mute icon on Hero or Flow's Note: confirm `audio.muted` toggles, both speaker icons switch to the muted-slash SVG, status updates to `"Muted"`, equalizer animation pauses, and mute preference persists after reload (`profile_audio_muted_v1`).
   - Click `🔍 Change`, search `"lofi"`, pick a track: confirm playback switches immediately across both players, persists in `profile_selected_track_v1`, and closes the popover/bottom sheet.
   - Click reaction emoji pills (`❤️`, `😄`, `👍`) in Row 4 Favorite Moments: confirm subtle bounce feedback.

### 2. Edge Cases
1. **Responsive Viewports (`1024px`, `768px`, `640px`, `360px`) & Long Text Strings:**
   - Resize smoothly across `1024px`, `768px`, `640px`, and `360px`: confirm `My Socials & Links` shifts cleanly `3 cols -> 2 cols -> 1 col`, the Selfie card stacks cleanly below `1024px` with `aspect-ratio: 4/3` (tablet) / `4/5` (mobile), and `Favorite Moments` stacks cleanly in 1 column on `< 768px`.
   - Add a custom game with a 40-character IGN (e.g., `VeryLongInGameUsernameWithoutSpaces12345`) and long ID string; verify `min-width: 0` and `overflow-wrap: anywhere` wrap cleanly with **zero horizontal overflow** (`document.documentElement.scrollWidth <= window.innerWidth`).
2. **Breakpoint Crossing (`768px`) State Cleanup:**
   - Open the mobile Floating Dock menu at `600px`, then resize viewport across `>= 768px` (and back after hovering desktop icons): verify mobile menu closes cleanly and no stale inline `width`/`height` magnification styles remain on dock links.
3. **Validation, Rapid Clicks & Reduced Motion:**
   - Submit empty or whitespace-only fields in Add Game: verify native/JS validation prevents saving blank cards and guides focus to the invalid field.
   - Rapidly click `Copy ID` multiple times: verify debounce resets the `2s` / `2.5s` timer cleanly without flickering.
   - Enable `prefers-reduced-motion: reduce`: verify dock spring scaling, stagger delays, hover lifts, and reaction bounces are suppressed while all navigation and state updates remain functional.

### 3. Failure Modes & Graceful Fallbacks
1. **Zero Leftover Contact References:**
   - Search the entire codebase for removed contact anchors, email fields, email copy handlers, or email URI links and confirm `0` hits, while `Copy ID` in `Game IDs & Accounts` continues triggering `✓ Copied` and the shared toast with zero console errors.
2. **Missing / Offline Images:**
   - Block or rename `profile.jpg`, `hero-banner.jpg`, `album-art.jpg`, `selfie.jpg`, and `moments/moment-1.jpg`: verify `.is-broken` renders `"AF"` initials on avatar/selfie and clean `--bg-subtle` SVG frames on banner/album/moments with `CLS = 0` and zero layout collapse.
3. **Clipboard API Unavailable / Denied:**
   - Disable `navigator.clipboard` (or simulate permission rejection / non-HTTPS `file://` context): verify Game `Copy ID` falls back to `document.execCommand('copy')` and, if blocked, displays a readable toast without throwing unhandled promise rejections.
4. **Offline Audius API & Corrupted Audio Storage:**
   - Block or simulate offline Audius API requests: verify `"Unable to load online tracks right now"` renders inline with a functional `Retry` button and zero unhandled console errors.
   - Set invalid JSON in `localStorage.setItem('profile_selected_track_v1', '{bad-json')` and reload: verify recovery resets cleanly without breaking Play or Mute controls.
- **Corrupted `localStorage` Game Payload:**
  - Set `localStorage.setItem('profile_game_accounts_v1', '{invalid-json')` or `'[null, 123]'` and reload: verify `js/games.js` catches the error cleanly, resets to the 3 default pre-seeded games (ML, COD, RoS), and produces **zero console errors**.
- **XSS Payload Injection Attempt:**
  - Enter `<script>alert('xss')</script>` or `<img src=x onerror=alert(1)>` into `Game Name`, `Account Name`, and `ID Number` and save: verify DOM rendering uses `.textContent` exclusively so the literal string renders safely as inert plain text with zero script execution.

---

## 6. Future Database Migration Blueprint

When upgrading from browser `localStorage` to a live backend (e.g., Supabase, Firebase, or a custom REST API + S3 object storage), the existing UI remains unchanged by keeping persistence behind async adapters:

### Suggested Database Schema

| Table | Key Columns | Purpose |
| :--- | :--- | :--- |
| **`profiles`** | `id`, `display_name`, `handle`, `welcome_badge`, `note_heading`, `note_subtitle`, `note_bio`, `note_tags`, `avatar_url`, `banner_url`, `theme_id`, `visits_count`, `followers_count`, `likes_count`, `updated_at` | Stores the owner's public identity, Hero welcome badge, *Flow's note* copy/tags, avatar & banner `https://...` CDN URLs, default active theme (`theme_id`), and engagement counters (`visits_count` incremented via Supabase `increment_profile_visit(profile_slug)` RPC for real cross-device NFC/QR card scans). |
| **`socials`** | `id`, `profile_id`, `platform`, `label`, `handle`, `url`, `sort_order`, `updated_at` | Replaces `profile_socials_v1` with persistent ordered social link cards scoped by `profile_id` (`https:`, `http:`, or `mailto:` URLs only). |
| **`moments`** | `id`, `profile_id`, `image_url`, `caption`, `reaction`, `sort_order`, `updated_at` | Replaces `profile_moments_v1` with persistent relational Favorite Moments gallery items (`source: "remote"`). |
| **`notebook_pages`** | `id`, `profile_id`, `image_url`, `caption`, `sticker`, `source`, `created_at` | Replaces `profile_memory_book_v1` with persistent relational memory book photo pages (`source: "remote"`). |
| **`game_accounts`** | `id`, `profile_id`, `game_key`, `game_name`, `short_code`, `fields_json`, `copy_value`, `copy_label`, `sort_order`, `updated_at` | Replaces `profile_game_accounts_v1` with persistent ordered PH game presets and custom game accounts (`[data-role="games-controls"]` gated behind owner auth; `Copy` always public). |
| **`audio_preferences`** | `id`, `profile_id`, `selected_track_id`, `default_track_json`, `last_source`, `muted_default`, `volume`, `updated_at` | Replaces `profile_selected_track_v1`, `profile_audio_source_v1`, `profile_audio_muted_v1`, and `profile_audio_volume_v1` with the owner's multi-source `default_track_json` (including `source`, `isPreview`, `isLive`), `last_source`, and `muted_default`. |

### One-File Swap Instructions (`js/storage.js`)
1. Keep [index.html](./index.html), [css/style.css](./css/style.css), and [js/main.js](./js/main.js) untouched (`js/main.js` already awaits `window.BannerStore.get()`, `save(file)`, and `remove()` with `"Saving..."` loading UI).
2. Inside [js/storage.js](./js/storage.js), replace the `localStorage` calls:
   - `get()`: Fetch `profiles.banner_url` and `updated_at` and return `{ url, source: url ? 'remote' : 'default', updatedAt }`.
   - `save(file)`: Upload the resized `<canvas>` `Blob` (or original image) to object storage (e.g., Supabase Storage / S3), obtain the public HTTPS URL, upsert `profiles.banner_url`, and return `{ record: { url, source: 'remote', updatedAt }, persisted: true }`.
   - `remove()`: Clear `profiles.banner_url` (and optionally delete the orphaned object) and return `{ url: null, source: 'default', updatedAt: null }`.
   - `ThemeStore.get()` / `ThemeStore.save(themeId)`: Read/upsert `profiles.theme_id` (`"pastel-aura" | "midnight-velvet" | "matcha-cream" | "rose-quartz"`) for the profile owner default while preserving optional visitor local preview overrides in `profile_theme_v1`.
   - `ProfileStore.get()` / `save(updates, avatarFile)` / `resetAvatar()`: Upload the `400×400` avatar Blob to Storage bucket (`avatars`), resolve public HTTPS URL, and upsert `profiles` identity + *Flow's note* columns.
   - `SocialsStore.getAll()` / `add()` / `update()` / `remove()` / `reorder()`: CRUD and batch `sort_order` upsert against `socials` scoped by `profile_id`.
   - `MomentsStore.getAll()` / `add()` / `update()` / `remove()`: Upload resized moment blobs to object storage and CRUD rows on `moments (id, image_url, caption, reaction, sort_order, updated_at)`.

### Owner Auth & Write Security Reminder
- Before enabling public database writes, gate `[data-role="banner-controls"]`, `[data-role="profile-controls"]`, `[data-role="socials-controls"]`, and `[data-role="moments-controls"]` behind authenticated owner sessions (hide them for anonymous visitors, render/enable them only when authenticated as the profile owner) and enforce database Row-Level Security (RLS) + object-storage write policies so only the authenticated profile owner can mutate `profiles`, `socials`, or `moments`.
