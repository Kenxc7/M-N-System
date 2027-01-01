# Design Specification — Clean White Bento Digital Diary (`design.md` v2.40)

- **Project:** Personal Profile, Social Links Hub & Game IDs Directory (*"Tambayan ng Social Links"*) — **M&N Card**
- **Aesthetic Direction:** *"Clean White with Soft Shadows"* modern Bento Grid over a 4-theme aura engine (`Pastel Aura`, `Midnight Velvet`, `Matcha Cream`, `Rose Quartz`)
- **Companion Implementation Plan:** [plan.md](./plan.md) · **Supabase Setup:** [supabase/SETUP.md](./supabase/SETUP.md)
- **Target Stack:** Pure Vanilla HTML5, CSS3 Custom Properties, ES6+ JavaScript + pinned `@supabase/supabase-js@2` UMD script (zero build tools)

---

## v2.45.1 Changelog — Magic Link Primary Owner Edit UI

- **Cleaner Default Verification Sheet (`css/style.css`):** Added `.owner-otp-helper`, frosted `.owner-otp-glass-btn` (`Done / Close`), and subtle `.owner-otp-fallback-toggle` + `.owner-otp-fallback-panel` keeping the 6-digit OTP grid collapsed by default so Magic Link owners see a calm, single-purpose confirmation sheet across all 4 themes (`>= 4.5:1` WCAG AA, `0px` horizontal overflow down to `360px`).

---

## v2.45 Changelog — Owner Edit 6-Digit Email OTP Design System

- **Crisp Frosted Auth Chrome (`css/style.css`):** Styled `.owner-edit-trigger`, floating `.owner-edit-bar` (emerald dot `#22C55E` + crisp `#F4F4F6` / `#1A1A1A` `Lock Card` pill), and responsive 2-step `#owner-otp-modal` (`min(420px)` centered desktop glass / rounded mobile bottom sheet with grab handle, `16px` email input, 6-column `otp-digit` grid fitting `360px` with `0px` overflow, `otpShake` error feedback, and `prefers-reduced-motion` safety) strictly using theme tokens across all 4 themes.

---

## v2.44 Changelog — Personal Profile Interactive Suite Design System

- **Personal Mode Surface Continuity (`css/style.css`):** Styled `.personal-mood-pill`, `.personal-bio-chips`, `.personal-action-row`, `#personal-share-modal`, `#personal-quickpay-modal`, and 3-tab `#profile-modal` controls using existing theme variables across **Pastel Aura**, **Midnight Velvet**, **Matcha Cream**, and **Rose Quartz** (`#FFFFFF` scanner-safe QR frames, `#007DFE` GCash / `#111418 + #00D084` Maya wallet cards, `16px` mobile inputs, `>= 44px` tap targets, `0px` horizontal overflow, and reduced-motion fallbacks).

---

## v2.43 Changelog — Executive Business Profile Suite Design System

- **Crisp White & Frosted Liquid Glass Extensions (`css/style.css`):** Styled `.biz-company-lockup`, `#business-about`, `#business-credentials`, `#business-reviews`, and 5-tab `#business-modal` controls exclusively with `v2.42.4` `--biz-*` tokens across **Midnight Velvet**, **Pastel Aura**, **Matcha Cream**, and **Rose Quartz** (zero warm brown/peach tint, `16px` mobile inputs/textareas/selects, `>= 44px` tap targets, and `prefers-reduced-motion` safety). Updated `Telegram` brand badge to `#26A5E4` sky-blue with white inline paper-plane SVG across both Personal and Business modes.

---

## v2.45.2 Changelog — Full-Width Card Slots & Lower 2-Column Workspace Design

- **Spatial Hierarchy & Controls (`css/admin.css`):** Full-width `#admin-directory` table with sticky frosted `<thead>` headers, subtle theme-aware thin scrollbars (`--adm-input-border`), fine-pointer translucent `44×4px` resize grip pill on the bottom rim, compact frosted `Expand` / `Collapse` pill with slim `72px` icon-only sidebar rail (`prefers-reduced-motion` safe), bounded `310px` `Recent Activity` feed, and horizontal ring + `2×2` tile `Card Breakdown` composition across all 4 `--adm-*` themes.

---

## v2.45.1 Changelog — Admin 3D Card & NFC Ripple Loading Curtain

- **Cross-App Visual Continuity (`admin.html`, `css/admin.css`):** Unified the Admin Console entry curtain with Sign-In (`v2.44`) and Profile Card (`v2.45`) using `--adm-curtain-*` tokens across `Midnight Velvet`, `Pastel Aura`, `Matcha Cream`, and `Rose Quartz` (`opacity` transition on `.admin-shell` reveal, `prefers-reduced-motion: reduce` static fallback, zero FOUC or `0`-KPI flash).

---

## v2.45 Changelog — Admin Avatar Framing & Unified 3D Card Curtain

- **Visual Continuity (`css/admin.css`, `index.html` critical CSS):** Framed uploaded circular profile photos cleanly inside `.admin-owner-avatar` (`34×34`) and `.admin-avatar__media` (leaving the online dot unclipped), and unified `index.html`'s frame-1 loading curtain with `login.html`'s matte-black 3D M&N Card + 3 concentric NFC ripple rings across all 4 themes with calm static reduced-motion fallbacks.

---

## v2.44.2 Changelog — Sign-In Cosmic Orbit Stage & Fixed Starfield Layering

- **Layered Depth & Orbit Composition (`css/login.css`):** Anchored `#login-starfield` strictly behind transparent layout wrappers on `html, body`'s cosmic obsidian-indigo backdrop and framed the matte-black 3D M&N Card inside a responsive `.login-orbit-stage` featuring a violet-indigo nebula glow, `1px` circular orbital ring, 4 glossy champagne-silver pearl spheres, and a pure-CSS 3D frosted glass cube.

---

## v2.44.1 Changelog — Locked Cosmic Starfield Sign-In Canvas

- **Brand Continuity (`css/login.css`, `js/login.js`):** Locked `login.html` to the exact `shop.html` deep space palette (`#07070D` → `#120E1E` radial backdrop, soft violet-indigo/subtle aura glow, twinkling `#F3ECFF`/`#FFFFFF` starfield canvas) and removed light-theme overrides and Theme Orb UI strictly on Sign-In while preserving Crisp White & Frosted Liquid Glass controls (`>= 4.5:1` WCAG AA) and 4-theme support elsewhere.

---

## v2.44 Changelog — Cinematic 3D Sign-In & NFC Handshake Design System

- **Crisp White & Frosted Liquid Glass Auth (`css/login.css`):** Standalone `--login-*` palette defaulting to `Midnight Velvet` (`#0B0C11` obsidian canvas, subtle cool indigo glow, smoked glass panel, crisp `#F4F4F6` primary CTA with `#141418` text) plus full WCAG AA adaptations for `Pastel Aura`, `Matcha Cream`, and `Rose Quartz`, zero warm brown/peach/champagne/teal accents, iconic matte-black 3D physical card across all themes, `16px` mobile inputs, `>= 44px` tap targets, `:focus-visible` outlines, and calm static reduced-motion fallback.

---

## v2.43 Changelog — Executive Bento Admin Dashboard Design System

- **Obsidian-Slate Bento & 4-Theme Admin Tokens (`css/admin.css`):** Introduced scoped `--adm-*` tokens defaulting `admin.html` to `Midnight Velvet` (`#111217` canvas, `#16171C` sidebar, `#1C1D24` cards, `#BDB8FC -> #A9A2F8` lavender spotlight card, `#EB865E` coral peak bar, `#C4C0FF` trend spline, crisp `#F4F4F6` primary CTA) with full contrast-verified adaptations for `Pastel Aura`, `Matcha Cream`, and `Rose Quartz`, pure CSS/inline SVG motion respecting `prefers-reduced-motion: reduce`, `16px` mobile inputs, `>= 44px` tap targets, and `0px` horizontal overflow down to `360px`.

---

## v2.42.4 Changelog — Business Mode Crisp White & Frosted Liquid Glass Tokens

- **Scoped `--biz-*` Design System (`css/style.css`):** Defined neutral Business Mode tokens for `Pastel Aura`, `Midnight Velvet` (eliminating champagne/peach/gold tints on dark glass in favor of crisp `#F4F4F6` / `rgba(255,255,255,0.07–0.22)` surfaces), `Matcha Cream` (`#2A3328`), and `Rose Quartz` (`#30222A`), with `>= 4.5:1` WCAG AA contrast and `2px solid var(--biz-focus-ring)` `:focus-visible` outlines. Leaves Personal Mode, emerald status dot, social icon brand colors, and 10 wallet brand themes unchanged.

---

## v2.42.3 Changelog — Flexible Payment Editor, Google Reviews Squircle & Crop Layering

- **Modal & Visual Polish (`css/style.css`):** Added `google_reviews` amber-gold squircle brand tokens for light themes (`#B45309`, WCAG AA) and `Midnight Velvet` (`#FBBF24`); raised `#crop-modal` z-index (`2595` backdrop / `2600` modal / `2650` toast) above `#business-modal`; enforced `[hidden]` suppression and `object-fit: cover` white-framed QR preview styling with `>= 44px` wrapping mobile button rows; added `.wallet-card--qr-only` balanced typography for QR-only Rolodex cards.

---

## v2.42.2 Changelog — 3-Band Desktop Bento, Direct Contact Hub & Auto-Scroll Moments

- **Layout Rhythm & Containment (`css/style.css`):** Balanced Business Mode into Band 1 (Full-width Hero, 2 CTA pills), Band 2 (Symmetric `1fr / 1fr` Bento grid: `Services` + `Official Channels` left, `Direct Contact & Info` + contained `3D Rolodex Wallet` right), and Band 3 (Full-width `FEATURED MOMENTS` infinite auto-scroll carousel) with uniform `20px 22px` desktop / `16px 18px` mobile card padding and crisp `white-space: nowrap` single-row headers.

---

## v2.42.1 Changelog — 3D Rolodex Perspective Card Stack & Locked QR Thumbnail

- **Wallet Motion & Framing (`css/style.css`):** Added 3D depth-slot transforms (`translate3d` + `scale` + brightness falloff), desktop peek-up hover lift, hinge-down/rise-up keyframes, brand-tinted ambient floor shadow pulse, minimal pagination dots, and clipped `48×48` rounded QR thumbnail framing (`object-fit: cover`).

---

## v2.42 Changelog — Executive Business Bento, Multi-Payment Brand Wallet & Featured Moments

- **Luxury Visual Architecture:** Added unified cinematic Business Hero (specular top hairline glint, emerald status pill, gold verified mark, single-row luminous Action Dock), asymmetric `Location` / `Store Hours` tiles, thumbnail-ready `Signature Menu & Services`, `Official Channels` `2×2` tiles, editorial `Featured Moments` gallery, 10-brand metallic Apple Wallet-style stacked payment cards (`GCash`, `Maya`, `BPI`, `BDO`, `UnionBank`, `GoTyme`, `SeaBank`, `Metrobank`, `PayPal`, `Custom`) with pure-white scanner-safe QR lightbox, staggered reveal motion (reduced-motion guarded), and responsive `1.32fr / 1fr` desktop Bento layout — strictly scoped to `body[data-profile-type="business"]`.

---

## v2.41.2 Changelog — Claim Screen Profile Mode Bento Selector

- **4-Theme Onboarding Selector (`css/style.css`):** Added `.mn-mode-grid` / `.mn-mode-tile` (`Personal` vs. `Business`) and `.mn-claim-mode-pill` using existing `--accent-warm`, `--accent-warm-text`, `--bg-pill`, `--text-main`, and `--text-muted` tokens (stacking cleanly icon-above-text at `< 480px`, `16px` mobile inputs, `0px` horizontal overflow at `360px`, reduced-motion guard).

---

## v2.41.1 Changelog — Business Profile Mode & Services / Price List Bento Card

- **Theme-Aware Business Bento System:** Added `#business-info`, `#business-services`, `#business-payments`, and the static 3-tab `#business-modal` (`max-height: 92dvh` mobile bottom sheet, `16px` inputs, `>= 44px` hit areas) strictly scoped to `body[data-profile-type="business"]` using existing `--bg-card`, `--bg-subtle`, `--bg-pill`, `--text-main`, `--text-muted`, `--accent-warm-text`, `--accent-warm-soft`, `--accent-dark`, and `--hero-wash-rgb` tokens for automatic WCAG AA contrast across **Pastel Aura**, **Midnight Velvet**, **Matcha Cream**, and **Rose Quartz**.

---

## v2.40.3 Mobile UX Polish — 3-Zone Rhythm, Proportioned CTAs & Scroll-Safe Order Panel (`shop.html`)

- **Mobile Viewport Polish (`360px–899px`):** Eliminated the inflated `Order via Messenger →` oval (`48px` / `44px` locked pills), added a compact `60px` gradient-scrimmed top header, unified the mobile bottom bar (dots + `Order Now →`, centered on Scene 4), compacted mobile Scene 4 with an unobstructed upper 3D flip-card window, hidden stray spheres, single-row `QUANTITY` stepper, `16px` inputs, and balanced Scene 1–3 typography & `44px` orbiting feature tiles.

---

## v2.40.2 Upgrade — Brushed-Titanium Smartphone & Retina OLED Display (`js/shop.js`)

- **Flagship Product Modeling:** Upgraded the 3D smartphone silhouette inside `shop.html` to a slim brushed-titanium frame with hairline antenna breaks, physical side buttons, jet-black glossy front glass bezel, subtle rear 3-lens camera island, refined 3D Dynamic Island with indigo lens glint, soft diagonal glass reflection (`"high"` tier), and a crisp `1024×2048` Midnight Velvet M&N Card UI with optional `assets/images/mn-phone-screen.jpg` live screenshot support.

---

## v2.40.1 Hotfix — Unobstructed 3D Card, Glowing Phone & Clean Button Clearance (`shop.html`)

- **Depth & Framing Polish:** Strictly pushed starfield (`z <= -3.5`) and orbiting accents (`z <= -1.85`, dimmed to `0.16` in Scene 4) behind the matte card, brightened the 3D smartphone with silver-titanium trim and self-lit `emissiveMap` screen, re-staged Scene 3 side-by-side so the card taps the upper-right edge cleanly beside the notification banner, lowered `Replay Tap` and `Flip Card` well below the 3D models across `360px–1440px`, and clamped Scene 4 desktop X-offset away from the left nav rail.

---

## v2.40 Changelog — Smart-Adaptive WebGL + GSAP Showcase (`shop.html`)

- **Volumetric 3D Stage & Tiered Fallback:** Upgraded `shop.html` to a persistent shared-stage **Three.js + GSAP** showcase (`ACESFilmicToneMapping`, `RoomEnvironment` PMREM studio reflections, dual warm champagne + cool violet rim lights, beveled metallic card body, sharp UV-normalized front/back textures, 3D phone chassis, translucent crystal cube, spheres, torus, and 3D NFC ripple rings) layered behind crisp DOM HUD controls (`5` orbiting feature tiles, `M&N Card Detected` banner, `Flip Card`, and frosted Messenger order panel), automatically degrading to `"lite"` on budget/in-app Android devices and `"fallback"` CSS 3D under reduced-motion or missing WebGL/CDN.

---

## v2.39 Changelog — Standalone Dark-Space Card Showcase (`shop.html`)

- **Cosmic 4-Scene Aesthetic (`css/shop.css`):** Deep `#07070D → #120E1E` radial space backdrop with champagne-violet aura, subtle starfield canvas, frosted glass top pills & overlay menu, desktop left nav rail / mobile bottom pagination dots, 3D CSS `preserve-3d` hardware card tilt & front/back flip, 5-tile orbiting phone feature stage, luminous concentric NFC tap ripples + slide-down detection banner, bottom-bordered `16px` mobile order form, and `prefers-reduced-motion` calm crossfade fallbacks.

---

## v2.38.1 Patch — Option 1 Interactive Micro-Glass Hero Stat Pills

- **Sculpted Stat Capsules (`#home` / `.hero-bottom-row`):** Replaced middot separators with 3 single-line frosted pearl/obsidian glass pills (`32px` desktop / `30px` mobile, `>= 44px` mobile tap target via `::after`), inline `13px` SVGs, calm read-only `Visits` pill, warm accent `Followers` active tint + check icon swap, soft rose `Likes` active tint + `scale(1 → 1.22 → 1)` heart pop, and `prefers-reduced-motion` static fallback across all 4 themes.

---

## v2.38 Changelog — Compact Hero Card Redesign (`#home`)

- **Sleek Player-Free Hero Layout:** Removed the duplicate `NOW PLAYING` liquid glass bar from inside `#home` (leaving `Flow's note` player untouched), refined display name/handle scaling (`clamp(1.25rem, 5vw, 1.55rem)` mobile / `clamp(1.5rem, 2.6vw, 1.85rem)` desktop), simplified top-right frosted `Change` pill, paired circular avatar (`72px` mobile / `100px` desktop) with camera badge, added subtle hairline `.hero-divider`, and placed middot-separated `Visits · Followers · Likes` inline beside the compact frosted `Edit` pill across all 4 themes.

---

## v2.37 Changelog — Mobile Typography, Editable Moments Header, Quick-Pick Scroll & Game Limits

- **Tighter Mobile Hierarchy (`< 768px` only):** Proportional Hero stats/name/pills, `14px` Bento card padding, `1.05rem–1.2rem` section headings, `32px` header pills (`>= 44px` via `::after`), compact Socials/Moments/Games rows, and strict `16px` mobile form inputs.
- **Editable `Favorite Moments` Header (`#moments-header-modal`):** Discreet pencil trigger matching `Flow's note` (auto-hidden in `data-mode="view"`), desktop dialog / mobile bottom sheet, live `0/28` & `0/56` counters, `Reset` / `Cancel` / `Save`.
- **Dynamic Quick-Pick Chip Strips:** Edge-hover scroll, wheel-to-horizontal, click-drag, subtle desktop hover scrollbar, and dynamic left/right fade masks (`data-scroll-start` / `data-scroll-end`) across both `#game-modal` and `#social-modal`.
- **Strict Game Input UX:** Inline `len/max` counter with max-limit pulse, live character filtering on typing & pasting, `aria-invalid` error border, and instant live preview sync across all 15 presets.

---

## v2.36 Changelog — Method 2 Admin, Login, Claim & View-Mode UI

- **Top-Bar-Only Admin Directory (`admin.html`, `css/admin.css`, `js/admin.js`):** Clean top-bar navigation (no left sidebar) with `M&N` emblem, pill search, live Theme Orb, high-contrast `+ Create Card Slot` CTA, and `Sign Out`; 4-column KPI Bento strip (`2×2` mobile) with dynamically computed `active / total` percentage and `+N today` badge; status filter pills + sortable directory table collapsing cleanly to stacked Bento cards on `< 768px` (`0px` overflow at `360px`).
- **Create Card Slots & One-Time Codes Modal:** Elevated frosted glass modal (`540px` desktop / mobile bottom sheet) with `Single Card` | `Batch Generate` segmented toggle, live `?u=` URL preview, warm peach-amber one-time notice strip, monospace `MN-XXXX-XXXX` copy rows, CSV export, and `@media print` sleeve slips (Claim Codes never embedded inside URLs).
- **Claim Your Card (`index.html?u=slug`, `js/claim.js`) & Login (`login.html`, `js/login.js`):** Desktop split Bento card (`42%` angled matte-charcoal NFC card preview with contactless wave SVG / `58%` form) and mobile single-column centered Bento card (`16px` inputs, `>= 46px` height, eye toggle, auto-formatted `MN-XXXX-XXXX`). Added `[data-mode="view"]` rules hiding all edit/upload/delete controls for public visitors while adapting seamlessly across all 4 themes.

---

## v2.35.1 Patch

- **Unified Default Brand Handles & IGNs (`index.html`, `js/games.js`, `js/storage.js`):** Standardized all 6 default `My Socials & Links` subtitles, static `aria-label` text, clean platform root URLs, `#social-modal` handle placeholder, all 3 default `Game IDs & Accounts` IGNs, and MLBB/CODM placeholders to **`M&N Card`** (with safe one-time migration for legacy `localStorage` defaults only; zero layout or theme changes).

---

## v2.35 Changelog

- **Slim Compact Mobile Bento (`max-width: 767px` ONLY):** Scoped compact Apple Wallet / Bento.me-inspired proportions strictly inside `@media (max-width: 767px)` (+ `<= 375px` micro-tuning) with desktop (`>= 768px`) visually unchanged: `10px` gaps, `18px` radii, `12px` card padding, `2.4:1` feathered Hero banner, single-line inline `Visits · Followers · Likes` + `Edit` pill, `42px` Hero `NOW PLAYING` strip, 2-column Row 2 (`1.24fr : 1fr`) pairing compact `Flow's note` with a matte-slate tappable `Memory Book` mini-cover (`68×91px` `3:4` hardcover), `~62px` full-width slim dark music strip via `#flow-player-mobile-slot`, `2×3` `46px` Socials micro-tiles, `168px` Moments peek carousel (`46%`/`62%` rhythm, overlaid caption/emoji pills), `50px` Game ID rows, single-row footer capsule, and tightened `.dock-mobile` clearance with invisible `44px` tap targets. Preserved `v2.27` arrowless `#socials`/Footer styling and all 4 themes.

---

## v2.34 Changelog

- **Searchable Frosted-Glass Social Platform Picker (`index.html`, `css/style.css`, `js/socials.js`):** Replaced the native OS `<select>` inside `#social-modal` with an integrated trigger (`50px` height, `16px` radius, soft `--accent-warm` ring) + frosted elevated popover (`#1C1D26` in `Midnight Velvet`, frosted white in light themes), `18px`/`28px`/`32px` tinted inline SVG brand squircles across all 14 platforms, right-edge-faded quick-pick chips, sticky `16px` search bar, `urlHint` subtitles, warm accent checkmarks, and `prefers-reduced-motion` static states.

---

## v2.33.1 Hotfix

- **Arrowless Edit Mode Horizontal Scroll & Hover Polish (`css/style.css`, `js/moments.js`):** Converted `.moments-card.is-editing .moments-viewport` to a native horizontal scroller (`touch-action: pan-x pan-y`, subtle `5px`/`6px` theme-aware scrollbar, snap paused during drag/edge-scroll) with uniform `clamp(...)` cards inside `width: max-content`. Added invisible `56px` desktop edge-hover glide (pausing over chips), mouse click-and-drag, boundary-aware wheel assist, and subtle desktop card/photo/chip hover states while keeping touch chips always `opacity: 1`.

---

## v2.33 Changelog

- **Taller Carousel & Full-View Uncropped Lightbox (`index.html`, `css/style.css`, `js/storage.js`, `js/moments.js`):** Increased `.moments-track` height to `380px` desktop / `320px` tablet / `275px` mobile (`40% / 80%` rhythm preserved, subtle hover-only magnifying-glass icon, zero helper clutter). Added static same-root `#moment-lightbox` (`z-index: 1700`, `blur(18px)` theme-aware scrim, `object-fit: contain`, frosted obsidian metadata pill on desktop / stacked card + top counter on mobile, `.is-mobile-lightbox`, `createdAt` date badge omitted when empty, prev/next chevrons, swipe, keyboard navigation, and `prefers-reduced-motion` fade).

---

## v2.32 Changelog

- **Floating Dock Cleanup (`js/floating-dock.js`, `index.html`):** Removed the `Instagram` icon from the desktop Floating Dock and `<noscript>` fallback so desktop and mobile both present the same 5 core section anchors + hairline divider + `Theme Orb` centered at bottom (`width: fit-content;`), leaving `#socials` (*My Socials & Links*) untouched.

---

## v2.31 Changelog

- **Memory Book Focus Mode (`index.html`, `css/style.css`, `js/notebook.js`):** Added static same-root `#notebook-focus-overlay` (`z-index: 1600`, `backdrop-filter: blur(14px)`, light/dark scrim opacity, `44px` frosted close button) with single-node FLIP zoom from Row 2 (`760ms`), Option 1 `0.5x` slow-mo direct unfold to Page `01` (`1200ms`, `rotateX(8deg) rotateY(-10deg) rotateZ(-1.5deg)` → flat settle), `1100ms` manual flips with directional `.sheet-sheen` light/shadow sweep, Reverse Close Flip (`260ms` stagger capped at `4` steps), Row 2 invisible spacers, `.is-mobile-focus` scaling (`0px` overflow at `360px`), and `prefers-reduced-motion` calm fade fallback. Zero idle loops, zero preview cascades, zero extra UI toggles.

---

## v2.30 Changelog

- **Dynamic Profile-Synced Notebook Cover Eyebrow (`css/style.css`, `js/profile.js`, `js/notebook.js`):** Connected `[data-notebook-eyebrow]` on the closed matte hardcover to `ProfileStore` + `mn:profile-updated` events for instant live updates on profile edits, resets, and future Supabase `?u=slug` user switches. Styled `.notebook-cover__eyebrow` with centered single-line ellipsis truncation directly above `"Memory Book"`.

---

## v2.29.1 Hotfix

- **Full-Bleed Hardcover Geometry (`css/style.css`):** Restored `position: absolute; inset: 0; width: 100%; height: 100%;` on `.notebook-cover-sheet .sheet-front`, consolidated duplicate cover rules, ensured full-height spine groove, and isolated `.cover-top-row` (`top: 16px; right: 16px; z-index: 2;`) well above the optically centered `[data-notebook-eyebrow]` + `"Memory Book"` lockup (`padding: 48px 18px 28px calc(18px + var(--spine-width))`).

---

## v2.29 Changelog

- **Centered Hardcover Lockup & Editable Cream Diary Pages (`index.html`, `css/style.css`, `js/storage.js`, `js/notebook.js`):** Optically centered the dynamic eyebrow + `"Memory Book"` lockup with a `10px` spine offset. Added warm cream ruled left pages (`#FAF7F1`, espresso ink `#24201C`, bronze stamp `#7A5B47`, `white-space: pre-wrap`) paired per spread with subtle `28px` corner pencil button (`44px` mobile hit area, `backface-visibility: hidden`), static same-root `#notebook-note-modal` (`z-index: 2200`, `420px` frosted desktop dialog / `.is-mobile-sheet` bottom sheet with `16px` mobile inputs, `0 / 220` counter, `Clear`), and optional diary fields in `+ Add Photo` backed by `NotebookStore.updatePageNote()` (`note_label`, `note_text`).

---

## v2.28 Changelog

- **Memory Book Minimal Helper Copy (`index.html`, `css/style.css`, `js/notebook.js`):** Removed `Interactive Notebook • Flip to browse`, `Tap to open`, and `← Tap to close`, keeping `.memory-book-footer` right-aligned (`justify-content: flex-end`) for the sticker pill, clean `.sheet-endpaper` vertical spacing, full keyboard `Enter`/`Space` open/close with `:focus-visible` cover outline, descriptive `aria-label` attributes, and the bottom 4-button action bar.

---

## v2.27 Changelog

- **Arrowless Socials/Footer Pills & Rounded `M&N CARD` Logo Emblem (`index.html`, `css/style.css`, `js/socials.js`, `js/loader.js`):** Removed decorative `↗` external-link arrows from `#socials` tiles and `.footer-fb-pill` (balanced padding, zero dead gutter). Replaced the loading curtain `filter: invert(1)` rule with a theme-aware rounded square `.mn-curtain__logo-frame` (`min(168px, 44vw)`, `border-radius: 28px`, light/dark rim + shadow) for `assets/images/mn-logo.jpg` with error-only HTML wordmark fallback, and wired `mn-logo.jpg?v=2.27` for favicon, touch icon, and `og:image`.

---

## v2.26 Changelog

- **UI Micro-Copy Cleanup & `M&N Card` Default Identity (`index.html`, `css/style.css`, `js/storage.js`, `js/profile.js`, `js/socials.js`):** Streamlined the footer Facebook capsule (`Follow us on Facebook ↗` with `.footer-fb-pill__tag` CSS removed), `#socials` tiles (inline SVG `↗` only, `.visit-word` CSS removed), and `#games` header (subtitle deleted, centered alignment). Replaced untouched default `Aeri / AugustFlow` / `@augustflow` identity strings with **`M&N Card`** / **`@mncard`** (`MN` initials fallback, deduplicated `<title>`), backed by safe legacy-default migration in `ProfileStore.get()`.

---

## v2.25 Changelog

- **Footer Facebook Page Glass Capsule CTA (`index.html`, `css/style.css`):** Replaced the 4 circular footer social icons with a single rounded Bento `.footer-card` (`24px` desktop horizontal split / `20px` mobile centered stack) pairing **`M&N CARD` — `THE MARK OF CONNECTION`** with a `48px` theme-aware `.footer-fb-pill` (`#1877F2` circular inline SVG emblem, `Follow us on Facebook`, responsive `Official Page` tag hidden `< 420px`, animated `↗` arrow disabled under `prefers-reduced-motion`), subtle `© 2026 M&N Card` line below, and crisp contrast across all 4 `v2.11` themes (`rgba(24, 119, 242, 0.06)` light tint / frosted white glass in `Midnight Velvet`).

---

## v2.24 Changelog

- **Memory Book Upload Modal Fix & Interactive Preview (`index.html`, `css/style.css`, `js/notebook.js`, `js/cropper.js`):** Fixed desktop backdrop/popover `z-index` inversion (`1100` backdrop / `1110` dialog) and prevented `#crop-modal` interactions from dismissing `#add-photo-dialog`. Added muted clickable `aria-disabled="true"` state on `+ Add to Notebook` when empty with `2s` error-highlighted picker + inline validation, rounded preview card with filename/size metadata and `Replace` / `Adjust` buttons (`>= 44px` mobile tap targets, `16px` mobile caption input), and theme-aware styling across all 4 `v2.11` palettes.

---

## v2.23 Changelog

- **Container-Safe Cropper Sheet & Accurate Local Error Feedback (`index.html`, `css/style.css`, `js/cropper.js`):** Moved `#crop-modal` + backdrop to static same-root siblings right after `#moment-modal` (no runtime `document.body.appendChild()`), replaced `100vw` modal width bounds with `100%`, added `.is-mobile-sheet` host-width fallback paired with `:not(.is-mobile-sheet)` inside `@media (min-width: 768px)` so narrow desktop phone-simulator frames render the `94dvh` bottom sheet cleanly, switched `File`/`Blob` reads to `FileReader.readAsDataURL()`, limited `img.crossOrigin = 'anonymous'` strictly to cross-origin `http(s)` URLs, eliminated open/close timer races with `session.openToken`, and split remote CORS/taint errors from local decode errors.

---

## v2.22 Changelog

- **Mobile Full-Height Cropper Bottom Sheet (`index.html`, `css/style.css`, `js/cropper.js`):** Fixed mobile visibility/script-order/hidden-override/`0×0` canvas timing bugs and upgraded `@media (max-width: 767px)` `#crop-modal` into a `94dvh` bottom sheet (`#16161D` in `Midnight Velvet`, frosted white in light themes) with edge-to-edge `#18181D` crop stage, L-shaped corner brackets, fade-out gesture hint pill, right-edge-faded aspect chips, accent-filled Zoom + centered zero-tick Angle sliders, 4-column transform row, and sticky `Cancel` / `Apply Crop` safe-area footer.

---

## v2.21 Changelog

- **Mobile Glass Pill Wave, Bounce & Sliding Indicator (`js/floating-dock.js`, `css/style.css`):** Added clipping-safe `::before` glass backdrop on `.dock-mobile` (`overflow: visible; touch-action: none;`), GPU-only Thumb-Scrub Wave Magnification (`1.28x`/`-6px` section peak, `1.18x`/`-4px` `Theme Orb`), viewport-clamped floating `.dock-mobile__tooltip`, Spring Tap Bounce + Neighbor Ripple, single sliding `.dock-mobile__indicator` highlight behind the 5 section tabs (no Instagram on mobile), optional `navigator.vibrate(8)` tick, and full `@media (prefers-reduced-motion: reduce)` fallbacks.

---

## v2.20 Changelog

- **Normalized Real Game Logos & Custom Searchable Combobox (`assets/images/games/*.jpg`, `index.html`, `css/style.css`, `js/games.js`):** Replaced letter-only boxes with crisp rounded squircle `.game-badge` logos across rows (`42px`), quick-pick chips (`18px` with right-edge fade mask), trigger (`28px`), and options (`32px`), keeping automatic letter-badge fallback for `Other / Custom Game` or missing images. Replaced the native game `<select>` with a frosted-glass `#game-select-menu` combobox (`#1C1D26` obsidian slate in `Midnight Velvet`, warm white in light themes, sticky `16px` mobile search, format hints, warm checkmark, `Escape` isolation) plus global `color-scheme` styling on native `<select>`/`<option>` elements.

---

## v2.19 Changelog

- **Smart Dynamic PH Game Presets Modal & Edit Mode (`index.html`, `css/style.css`, `js/games.js`):** Upgraded `#games` header with `[data-role="games-controls"]` (`Edit`/`Done`, `+ Add Game`), theme-aware centered frosted dialog (`460px` desktop) / mobile bottom sheet (`16px` inputs, `44px` quick-pick chips for `MLBB`, `Roblox`, `CODM`, `Valorant`, `Genshin`, `HOK`), live badge + preset `<select>` (14 PH presets + `Custom`), side-by-side `mlbb` ID pair, live mini-preview strip, dynamic Copy labels (`Copy @User`, `Copy Riot ID`, `Copy UID`, `Copy Tag`, `Copy Code`), and full Edit Mode (`↑`/`↓`/Edit/2-step Delete + dashed `+ Add Game` slot).

---

## v2.18 Changelog

- **Visits · Followers · Likes Hero Engagement Bar (`index.html`, `css/style.css`, `js/stats.js`):** Replaced `Following` with borderless read-only **`Visits`** (`eye` SVG + animated `+1` scan feedback badge) beside uniform `16px`-radius frosted glass capsules for **`Followers`** (`user-plus` ↔ `user-check`, accent border/tint) and **`Likes`** (`heart` outline ↔ `#FB7185` solid fill + gentle pop), styled with `v2.11` theme tokens over the `v2.17` Full-Card Atmospheric Wash (`>= 44px` mobile hit heights, `1.3K`/`1M` compact display, exact `title`/`aria-label`, and zero-motion fallbacks).

---

## v2.17 Changelog

- **Full-Card Atmospheric Wash Hero (`index.html`, `css/style.css`, `js/main.js`):** Eliminated the fixed-height top banner cutoff line by converting `.hero-banner` into a full-card `inset: 0` background layer with `object-position: center 22%`, progressive vertical blur mask (`::before`), and theme-adaptive `--hero-wash-rgb` multi-stop mist veil (`::after`). Foreground identity rows use clean padding (`132px` desktop / `92px` mobile / `84px` `<= 380px`) with subtle readability halos, `[data-role="banner-controls"]` sits at `z-index: 5`, `.hero-player` blends optically across light & obsidian themes, and `ImageCropper` defaults banners to `Full Card 2.4:1`.

---

## v2.16 Changelog

- **3-Tab Multi-Source `Change Song` Selector (`index.html`, `css/style.css`, `js/music.js`):** Added theme-aware ARIA segmented tabs (`Full Songs`, `Top Hits · 30s`, `Live Radio`), scrollable quick mood filter chips, per-tab attribution footer, compact `30s` micro-badges, and pulsing `LIVE` badges using existing `v2.11` CSS custom properties (`44px` mobile tap height, `16px` mobile search input, crisp `360px` fit, desktop `396px` popover).
- **`30s preview` & `LIVE` Player States:** Added subtle `30s` / `LIVE` badges on Hero Card and *Flow's note*, pulsing `#F43F5E` Live status dot, `LIVE STREAM` / `24/7` readouts (zero `NaN`), calm uniform live-meter bars with disabled seeking (`aria-disabled="true"`), dimmed Repeat control in Live mode, dynamic `"X stations · Live"` `"Up next"` summary, and `@media (prefers-reduced-motion: reduce)` guards.

---

## v2.15 Changelog

- **Universal Photo Crop, Zoom & Angle Adjuster (`#crop-modal`, `js/cropper.js`):** Theme-aware frosted dialog (`560px` desktop) / `94dvh` bottom sheet (mobile) stacking cleanly at `z-index: 2500` above `#profile-modal`, `#moment-modal`, and `#add-photo-dialog` with capture-phase `Escape` isolation. Features HiDPI `<canvas>` crop stage (`#141418` neutral frame), circle/rect `evenodd` scrim masks, rule-of-thirds grid, aspect-ratio preset pills (hidden when locked to 1 preset), `Zoom` / `Angle` sliders, `44px` mobile `Rotate -90°/+90°` / `Flip` / `Reset` controls, and compact `Adjust` re-crop buttons.

---

## v2.14 Changelog

- **Self-Service Profile & Socials Controls (`index.html`, `css/style.css`, `js/profile.js`, `js/socials.js`):** Added subtle owner-gated `[data-role="profile-controls"]` (`Edit Profile` pill shortened to `"Edit"` on `<= 380px`, `30px` circular avatar camera badge with `44px` mobile hit area, and *Flow's note* pencil icon) and `[data-role="socials-controls"]` (`Edit`/`Done` pill, `+ Add Link` CTA, dashed `+ Add Link` Edit Mode slot, `#socials-empty` state, and `↑`/`↓`/Edit/Delete action chips styled via existing `v2.11` theme custom properties).
- **Theme-Aware Frosted Modals / Mobile Bottom Sheets (`#profile-modal`, `#social-modal`):** Centered blurred frosted dialogs on desktop (`>= 768px`, `460px` / `440px` width, dimmed scrim) and `88dvh` bottom sheets on mobile (`< 768px`, grab handle, `16px` inputs, `env(safe-area-inset-bottom)`, auto-hiding `.dock-mobile`). Includes `76px` circular avatar square-crop preview with derived initials fallback, 14 inline SVG platform icons, 2-step inline `Reset Defaults` / `Remove` confirmation, and full 7-way mutual exclusion across all site overlays.

---

## v2.13 Changelog

- **M&N CARD Breathing Aura Curtain & Top Hairline Progress Bar (`index.html`, `js/loader.js`):** Added critical inline `#mn-curtain` styling immediately after the `data-theme` hydrator so the **`M&N` / `M&N CARD — THE MARK OF CONNECTION`** breathing orb lockup and `"Loading..."` pill bar render on first paint in all 4 themes with built-in typographic fallback when `assets/images/mn-logo.png` is absent, clearing on `DOMContentLoaded` or `<= 2.5s` max timeout alongside the fixed `2px` `#mn-top-progress` accent indicator (`window.AppLoader`).
- **Glass Shimmers, Buffering Arc & `"Slow connection · Retry"` Pill (`css/style.css`, `js/music.js`):** Added theme-adaptive `--shimmer-base` / `--shimmer-highlight` glass skeletons, `.media-blur-up` image transitions (zero shimmer on cached images, `fetchpriority="high"` on Hero images, `loading="lazy"` on below-the-fold Moments), `.flow-player.is-playlist-loading` ghost state, `150ms`-debounced `.is-buffering` rotating accent arcs + `#F59E0B` `"Buffering..."` status on Hero & Flow's Note, 4-row `Change Song` skeletons, and `#mn-network-pill` positioned bottom-right (`>= 768px`) / centered above `.dock-mobile` (`< 768px`), with static `@media (prefers-reduced-motion: reduce)` fallbacks.

---

## v2.12 Changelog

- **Favorite Moments Edit Mode & Reusable Modal (`#moments`, `#moment-modal`):** Added `[data-role="moments-controls"]` (`• Scroll paused`, `Edit` / `Done` toggle, `+ Add Photo` CTA) to the `#moments` header, plus theme-aware Edit Mode overlays (`--accent-warm` hairline borders, top-right frosted `Edit` & 2-tap `Confirm?` Trash chips on unique cards, horizontal snap track with disabled edge fade masks, dashed `+ Add` end slot), single/empty states (`0` empty card, `1` wide card), and `#moment-modal` (centered frosted glass dialog on `>= 768px` / mobile bottom sheet on `< 768px` with `16px` caption input, 6 reaction emoji buttons, inline 2-step `Remove`, and `window.MomentsStore` `<canvas>` `1000px` JPEG compression).

---

## v2.11 Changelog

- **Multi-Theme CSS Variable Architecture (`css/style.css`, `index.html`):** Scoped semantic color, aura mesh (`--aura-mesh`), Hero fade (`--hero-banner-fade`), adaptive Hero liquid-glass (`--hero-player-*`), Notebook stage (`--notebook-stage-bg`), Game ID pill (`--bg-id-pill`), dock (`--bg-glass`, `--dock-active-bg`), and dialog tokens under `:root` (`pastel-aura`), `[data-theme="midnight-velvet"]` (WCAG AA Dark Mode on `#0E0E13` / `#18181F` with `#F4F4F6` & `#A6A6B4` text and dark translucent Hero glass bar), `[data-theme="matcha-cream"]` (`#F6F4EE` Cozy Cafe), and `[data-theme="rose-quartz"]` (`#FDF7F9` Dreamy Blush), hydrated synchronously before paint via an inline `<head>` script reading `profile_theme_v1`.
- **Dock Theme Orb & 2×2 Theme Picker (`js/floating-dock.js`, `js/theme.js`, `js/storage.js`):** Appended a vertical hairline divider + dual-tone gradient orb trigger to desktop and mobile docks (`40px` mobile visual / `44px` tap area at `360px+`) controlling `#theme-picker-dialog` (desktop `280px` glass popover above dock / mobile bottom sheet with `.dock-hidden` and sibling dialog mutual exclusion), persisted via `window.ThemeStore` (`profile_theme_v1` -> future `profiles.theme_id`).

---

## v2.10 Changelog

- **Infinite Auto-Scroll Editorial Carousel (`#moments`, `css/style.css`, `js/moments.js`):** Replaced the static 3-column desktop grid and mobile snap strip in `Favorite Moments` with a pure-Vanilla infinite auto-scroll carousel matching `embla-carousel-auto-scroll` behavior (`loop: true`, `startDelay: 100`, `stopOnMouseEnter: true`, `stopOnInteraction: false`), styled with a shared track height (`300px` desktop / `220px` mobile), subtle horizontal `mask-image` edge fades (`4%` desktop, `2.5%` mobile), and alternating `40% / 80%` desktop (`44% / 82%` mobile, `min-width: 156px` narrow) white rounded cards.
- **Parity-Safe Loop & Accessibility Safeguards:** Paired odd card counts (`N = 3`) with an inverted-width cloned pass (`2 × N = 6` cycle) plus viewport-filling clones marked `aria-hidden="true"` and inner buttons `tabindex="-1"`, paused motion on fine-pointer hover, `focusin`, off-screen `IntersectionObserver`, `document.hidden`, and `prefers-reduced-motion: reduce`, added `ResizeObserver` sub-pixel `loopWidth` recalculation, and synced `.reaction-pill` bounce + `aria-pressed` state across clones via `data-moment-id` without drag-click conflicts.

---

## v2.9 Changelog

- **3D Flipping Memory Book (`#memory-book` replacing `#selfie`):** Replaced the static Selfie card with an interactive 3D notebook Bento card beside `Flow's note` in a balanced **`1.15fr : 1fr`** desktop split (`>= 1024px`), featuring a serif italic `Memory Book` header, live `X Pages` counter, `+ Add Photo` pill, matte soft-slate `.notebook-stage` (`#6B7088 -> #4E5368`), `perspective: 1500px` 3D book assembly (matte charcoal `#222226` hard cover with spine groove, double-sided `rotateY(-180deg)` leaves with inner spine creases, dynamic `z-index` management, and up to 3 peeking stack offsets), 4 circular bottom action buttons, bottom `.memory-book-footer` (`Interactive Notebook • Flip to browse` + `"you so pretty cute! ✨"` pill), and `@media (prefers-reduced-motion: reduce)` opacity crossfade fallback.
- **Database-Ready `NotebookStore` & Add Photo Sheet (`js/storage.js`, `js/notebook.js`):** Added `window.NotebookStore` (`profile_memory_book_v1`, 3 pre-seeded pages including `Selfie — GRWM look`, `900px` / `0.80` JPEG compression, quota recovery) and `#add-photo-dialog` desktop popover / mobile bottom sheet (auto-hiding `.dock-mobile`, `16px` caption input, `"Saving..."` busy state, auto-flip to newly added pages, and user-page delete actions).

---

## v2.8 Changelog

- **Thumb-First Compact Bento Mobile Layout (`css/style.css`):** Tightened mobile rhythm (`14px 12px calc(96px + env(safe-area-inset-bottom))`, `14px` card gaps, `20px` card radius), fixed `.flow-player` corner clipping across all viewports (`isolation: isolate; transform: translateZ(0);`), refactored mobile `.flow-player` (`<= 767px`) into a compact horizontal header (`68px × 68px` cover + right status/Heart/`Change`/title/artist, `32`-bar waveform, 6-icon transport row with synced Mute button, hidden volume slider, and `46px × 46px` `"Up next"` thumbnails), upgraded `#socials` mobile into a `2 × 3` tile grid (`min-height: 66px`, `32px` icon chips, top-right `visit ↗` / `↗`), and narrowed mobile `#moments` peek cards to `74%`.
- **Game IDs Safe `Edit` Mode & Clean 2-Line Stack (`index.html`, `css/style.css`, `js/games.js`):** Added an `Edit` / `Done` toggle pill beside `+ Add Game` that hides per-row trash buttons by default until editing is active (and auto-exits when `+ Add Game` opens), and styled `ID Number` as a subtle `#F5F3EF` tabular-numeral pill beside `IGN` without a dangling `•` separator.
- **Centered 1-Tap Mobile Bottom Glass Tab Pill (`js/floating-dock.js`, `css/style.css`):** Replaced the bottom-right hamburger FAB with a centered frosted white pill (`rgba(255, 255, 255, 0.84)`, `blur(16px) saturate(160%)`, `bottom: calc(14px + env(safe-area-inset-bottom))`) housing 5 direct `44px × 44px` navigation tabs (`Home`, `Music`, `Socials`, `Moments`, `Games`) with `IntersectionObserver` scroll-spy (`aria-current="location"`) and `.dock-hidden` suppression while mobile bottom sheets are open, preserving the desktop 6-icon spring dock unchanged.

---

## v2.7 Changelog

- **Dark Ambient Obsidian Glass Player (`.flow-player` inside `#about`):** Upgraded the *Flow's note* music widget to a floating dark obsidian frosted panel (`rgba(18, 18, 22, 0.92)`, `1px solid rgba(255, 255, 255, 0.14)`, `border-radius: 22px`) over a clean `rgba(255, 255, 255, 0.94)` outer card, driven by double-buffered blurred album-art glow layers (`.flow-player__glow-a` / `.flow-player__glow-b`, `blur(48px) saturate(175%)`, `0.55s` crossfade, warm radial fallback) and crossfading square artwork (`168px` desktop, centered `min(220px, 68%)` mobile), while leaving the Hero Card crystal-clear glass bar (`v2.6`) untouched.
- **Deterministic Waveform Scrubber, Transport & Synced Volume:** Added a 44-bar (`32` on `< 400px`) hash-seeded vertical waveform scrubber (`#FFFFFF` played / `rgba(255,255,255,0.24)` unplayed, pointer-drag + `ArrowLeft`/`ArrowRight` ±5s seek, elapsed + negative remaining timestamps), status dot (`#22C55E` playing, `#F59E0B` buffering, muted gray), Heart/Like (`#FB7185`, `profile_liked_tracks_v1`), Shuffle, `48px` white Play/Pause, 3-state Repeat (`off` -> `all` -> `one`), and `--vol-pct` volume slider (`profile_audio_volume_v1`) bi-directionally synced with the Hero Card Mute toggle (`profile_audio_muted_v1`).
- **Sliding `"Up next"` Queue Rail & Mobile Refinements:** Added a translucent queue capsule with dynamic track/minute summary, `1:1` thumbnails, and a sliding glass selection lens (`.flow-queue__lens`, `0.34s` spring glide on hover-capable desktop, swipeable snap rail on `< 768px`, and `prefers-reduced-motion: reduce` motion suppression).

---

## v2.6 Changelog

- **Full-Width Fade Banner & Overlapping Profile Header (`#home`):** Redesigned the Hero Card into a vertical editorial stack: full-width top fade banner (`.hero-banner`, `240px` desktop, `172px` mobile, `160px` `<= 380px`, `.hero-banner::after` smooth fade into white), overlapping `.hero-profile-row` (`margin-top: -72px` desktop / `-48px` mobile) with left display name (`clamp(1.65rem, 3.2vw, 2.35rem)`), `@augustflow` handle, welcome pill, and DB-ready stats (`[data-stat="following"|"followers"|"likes"]`) balanced by a right overlapping circular avatar (`132px` desktop, `84px` mobile, `76px` `<= 380px`).
- **Crystal-Clear Liquid Glass `NOW PLAYING` Capsule & Translucent Card Base:** Upgraded `.hero-card` to a top-opaque-to-bottom-translucent surface (`rgba(255, 255, 255, 0.96)` -> `0.48`, `blur(14px)`) so the pastel mesh aura (`body::before`) shines visibly through the colorless `.hero-player` pill (`backdrop-filter: blur(16px) saturate(165%)`, diagonal specular `::before` highlight, optical inset rim shadows, glossy dark charcoal Play/Pause circle, warm bronze `#8C5E44` / `#C79A7B–#9A6B52` accents, and `@supports not` fallback).
- **Clear-Glass Banner Controls & 2-Row Mobile Glass Player:** Styled `[data-role="banner-controls"]` (`Change Banner` + conditional `Reset`) with clear optical glass (`blur(12px) saturate(140%)`), white text shadows, and `44px × 44px` mobile hit targets; switched `.hero-player` at `<= 767px` to `border-radius: 22px`, `blur(12px) saturate(145%)`, Row 1 (`Play + Meta + Mute`) and Row 2 (`Progress + Tabular Timer + Equalizer`).

---

## v2.4 Changelog

- **Hero Banner Scrim & Frosted Controls (`index.html`, `css/style.css`):** Added `.hero-banner__img`, a bottom contrast scrim (`linear-gradient(to top, rgba(0, 0, 0, 0.2), transparent 55%)`) keeping the floating `Now Playing` bar readable over bright uploads, and top-right frosted controls (`[data-role="banner-controls"]`, `top: 12px; right: 12px; z-index: 3`) containing a frosted `Change Banner` pill (`rgba(255, 255, 255, 0.80)`, `backdrop-filter: blur(8px)`, `12px`), `"Saving..."` busy indicator (`aria-busy="true"`), and conditional circular `Reset` button.
- **Database-Ready Async Banner Adapter (`js/storage.js`):** Added `window.BannerStore` (`get()`, `save(file)`, `remove()`) persisting `{ url, source, updatedAt }` records in `profile_custom_banner_v1` with `<canvas>` downscaling (`1200px`, `0.82` JPEG) so future remote DB migration swaps only `js/storage.js`.

---

## v2.3 Changelog

- **Synced Audius Online Music Engine (`js/music.js`):** Replaced the simulated audio loop with a shared Vanilla HTML5 `<audio>` engine powered by the keyless Audius Public REST API (`https://api.audius.co/v1`, `app_name=profile_hub`), loading top 6 `lofi rnb` tracks by default and keeping Hero `Now Playing` and `Flow's note` synchronized across Play/Pause, Prev/Next, real `currentTime / duration`, clickable progress seek, and dynamic album artwork (with gradient music-note fallback).
- **`Change Song` Search Popover & Mobile Bottom Sheet:** Added a soft-cream `Change` pill beside Flow's Note audio controls opening an elevated `20px`-radius desktop popover (`>= 768px`) or fixed mobile bottom sheet (`< 768px`, grab handle + blurred scrim + body scroll lock + dock auto-close) with debounced (`350ms`) Audius search, active green equalizer highlight, `profile_selected_track_v1` persistence, and offline retry UI.
- **Synced Volume Toggle / Mute Buttons:** Added inline speaker-with-waves / speaker-with-slash toggle buttons (`36px × 36px` visual, `44px × 44px` mobile hit target, `0.85` unmuted volume) to both Hero `Now Playing` and `Flow's note`, pausing equalizer bar animation when muted, displaying `"Muted"` status, and persisting state under `profile_audio_muted_v1`.

---

## v2.2 Changelog

- **Mobile Container & Card Scaling (`max-width: 767px`):** Standardized mobile page padding to `16px 14px calc(104px + env(safe-area-inset-bottom))`, `20px` Bento card radius, `18px` card padding, and `16px` vertical gaps, while keeping desktop (`>= 1024px`) unchanged.
- **Mobile Hero Stack, `4:3` Selfie & `1`-Col Socials:** Arranged the mobile Hero card vertically (Avatar + Name + welcome pill row on top, `16:10` banner in the middle, full-width `Now Playing` card cleanly anchored underneath), constrained the mobile Selfie card to `aspect-ratio: 4 / 3` (`object-position: center 20%`), and ensured `My Socials & Links` renders a `1`-column stack (`gap: 10px`, `min-height: 52px`) across all `< 768px` viewports.
- **Favorite Moments Horizontal Snap Carousel (`< 768px`):** Replaced the mobile vertical stack with a touch-friendly horizontal scroll-snap carousel (`overflow-x: auto`, `scroll-snap-type: x mandatory`, hidden scrollbar, `flex: 0 0 78%` cards peeking on the right edge) with `0px` page horizontal overflow.
- **Add Game Mobile Bottom Sheet & Scroll Lock (`js/games.js`):** Upgraded `< 768px` Add Game modal into a smooth slide-up bottom sheet (`z-index: 1100`, `24px 24px 0 0` radius, `36px × 4px` grab handle, `16px` input font size, `env(safe-area-inset-bottom)` padding, blurred `rgba(26, 26, 26, 0.25)` scrim, body scroll lock with resize cleanup at `768px`).
- **Mobile Floating Dock Open/Close Sync (`js/floating-dock.js`):** Positioned at `bottom: calc(20px + env(safe-area-inset-bottom)); right: 16px;`, added charcoal (`#1F1F1F`) + white `×` active toggle state for the `50ms` staggered 6-icon stack, and wired auto-dismissal whenever the `Add Game` bottom sheet opens.

---

## v2.1 Changelog

- **Removed "Get in Touch" Card & Contact Dock Link:** Completely removed the email contact card, read-only email field, email copy/compose buttons, duplicate contact social pills, and the Contact item from the Floating Dock (`DOCK_ITEMS` and `<noscript>` fallback).
- **Equal-Height Row 2 (`Flow's note` + `Selfie`):** Rebalanced Row 2 into a 2-column Bento split (`minmax(0, 1.38fr) minmax(0, 1fr)` on `>= 1024px`, `align-items: stretch`) where `Flow's note` uses flex-column `justify-content: space-between; height: 100%` and the full-bleed `Selfie — GRWM look` card matches its height (`min-height: 280px`, `object-position: center 20%`), stacking cleanly into 1 column below `1024px` with `aspect-ratio` framing (`4/3` tablet, `4/5` mobile).
- **Promoted `My Socials & Links` to Full-Width Row 3 (3×2 Grid):** Moved `My Socials & Links` into a standalone full-width Bento card (`padding: 24px`) with a responsive `3 × 2` desktop grid (`>= 1024px`), `2 × 3` tablet grid (`640px–1023px`), and `1`-column mobile stack (`< 640px`), shifting `Favorite Moments` to Row 4 and `Game IDs & Accounts` to Row 5.
- **Symmetrical 6-Item Dock, Pastel Aura & Shared Toast:** Standardized the desktop dock to `width: fit-content` with symmetric horizontal padding (`padding: 0 16px 12px; gap: 14px;`) for the 6 items (`Home`, `About`, `Socials`, `Moments`, `Games`, `Instagram`), preserved the `body::before` pastel mesh aura and `rgba(255, 255, 255, 0.92)` cards, and retained `showToast()` in `js/main.js` exclusively for Game IDs `Copy ID` feedback.

---

## v2.0 Changelog

- **Removed Top Navbar:** Eliminated all top bar navigation; the page opens directly with generous top whitespace above the full-width Hero Card, making the fixed **Vanilla JS Floating Dock** at the bottom the sole primary navigation.
- **Promoted Favorite Moments to Row 3:** Moved **Favorite Moments** out of the left Bento column into a full-width Row 3 container showcasing 3 equal-width white rounded photo cards side-by-side on desktop (1-column stack on mobile) with bottom-right reaction pills (`❤️`, `😄`, `👍`), interactive click-bounce feedback, and clean centered captions.
- **Added Game IDs & Accounts (`#games`) in Row 4:** Introduced a full-width interactive directory with 3 pre-seeded defaults (`Mobile Legends (ML)`, `Call of Duty (COD)`, `Rules of Survival (RoS)`), one-click `Copy ID` with a 2-second green `✓ Copied` pill state, an elevated Add Game Popover/Modal, user-entry delete controls, `localStorage` persistence (`profile_game_accounts_v1`), and strict `textContent` XSS protection.
- **Finalized Floating Dock & Consolidated Styles:** Updated `DOCK_ITEMS` (`Home`, `About`, `Socials`, `Moments`, `Games`, `Contact`, plus external social shortcut), standardized `:root` tokens (`--bg-subtle`, `--accent-warm`, `--accent-dark`, `--success-bg`, `--success-text`, `--radius-sm: 10px`, `max-width: 1040px`), and consolidated all styling into `css/style.css`.

---

## Design Philosophy & Vibe

- **Aesthetic:** Cozy, tactile digital diary meets modern editorial Bento Grid. Pristine white paper cards rest gently on an airy off-white canvas, punctuated by warm cream pill accents, expressive serif diary headings, candid lifestyle photography, and an interactive gamer ID directory.
- **Layered Luminance:** Separation between the page canvas (`#F9FAFB`), floating cards (`#FFFFFF`), and warm inset surfaces (`#FAF8F5`, `#F3EFE9`) relies on ultra-soft ambient shadows and subtle `6%` hairline borders rather than harsh outlines or heavy saturation.
- **Warm Restraint:** Deep charcoal (`#1A1A1A` / `#1F1F1F`) and muted slate (`#555555`) carry crisp editorial readability, while warm terracotta-taupe (`#B28268`) and soft cream (`#F3EFE9`) deliver cozy warmth alongside calm semantic feedback (`#EBF7EE` / `#1E7E34` for copy confirmations).
- **UI Pattern & Elevation Model:**
  - Generously rounded Bento containers (`24px` outer cards, `16px` nested mini-cards/media frames, `10px` inner icon chips & thumbnails, `9999px` pills).
  - Tactile, low-amplitude micro-interactions: `1–3px` hover lifts, diffuse shadow expansion, `↗` directional nudges, reaction pill bounces, and crisp keyboard `:focus-visible` outlines.
  - **WCAG 2.1 AA Integrity:** Primary and secondary text tokens meet `>= 4.5:1` contrast against white, subtle cream, and success surfaces; `--accent-warm` (`#B28268`) is reserved for icons, progress fills, and borders (`>= 3:1` UI contrast), paired with `--accent-warm-text` (`#8C5F47`) for small accent text labels (`>= 4.5:1`).

---

## 1. Visual Design System & CSS Custom Properties (`:root`)

All visual styling in `css/style.css` MUST consume these exact `:root` tokens first, backed by semantic spacing, layout, and z-index helpers.

```css
:root {
  /* ==========================================================================
     1. Approved v2.1 Core Palette & Semantic Surfaces
     ========================================================================== */
  --bg-page: #F9FAFB;                  /* Pristine off-white canvas under body::before pastel aura */
  --bg-card: rgba(255, 255, 255, 0.92); /* Translucent white Bento card surface */
  --bg-surface-solid: #FFFFFF;         /* Opaque white popover, tooltip & control surfaces */
  --bg-subtle: #FAF8F5;                /* Warm parchment inset (audio bar, popover fields) */
  --bg-pill: #F3EFE9;                  /* Soft cream badge, tag, dock circle & icon chip */
  --bg-glass: rgba(255, 255, 255, 0.85); /* Translucent desktop Floating Dock capsule */

  --text-main: #1A1A1A;                /* Primary editorial copy (~16.8:1 on card surface) */
  --text-muted: #555555;               /* Subtitles, handles, timestamps, captions (~7.1:1) */

  --accent-warm: #B28268;              /* Warm taupe accent (progress fill, icon highlights, borders) */
  --accent-warm-text: #8C5F47;         /* WCAG AA small-text warm accent (~5.1:1 on card surface) */
  --accent-warm-soft: rgba(178, 130, 104, 0.14); /* Subtle warm hover highlight */
  --accent-dark: #1F1F1F;              /* Primary charcoal CTAs (+ Add Game, + Save Game) */

  --success-bg: #EBF7EE;               /* Soft mint pill fill for "✓ Copied" state */
  --success-text: #1E7E34;             /* Deep forest text for "✓ Copied" (~4.66:1 on #EBF7EE) */

  /* ==========================================================================
     2. Borders & Soft Shadows
     ========================================================================== */
  --border-subtle: 1px solid rgba(0, 0, 0, 0.06);
  --border-hover: 1px solid rgba(178, 130, 104, 0.35);
  --border-input: 1px solid rgba(0, 0, 0, 0.09);

  --shadow-soft: 0 4px 24px rgba(0, 0, 0, 0.04), 0 2px 8px rgba(0, 0, 0, 0.02);
  --shadow-hover: 0 8px 32px rgba(0, 0, 0, 0.07);
  --shadow-popover: 0 12px 36px rgba(0, 0, 0, 0.10);
  --shadow-pill: 0 6px 20px rgba(0, 0, 0, 0.06), 0 1px 4px rgba(0, 0, 0, 0.03);
  --shadow-sticker: 0 6px 18px rgba(26, 26, 26, 0.10);

  /* ==========================================================================
     3. Border Radii
     ========================================================================== */
  --radius-lg: 24px;                   /* Main Bento cards, Hero, Moments, Game IDs container */
  --radius-md: 16px;                   /* Social mini-cards, media frames, game rows, photo cards */
  --radius-sm: 10px;                   /* Icon chips, thumbnails, badges, input fields */
  --radius-full: 9999px;               /* Avatars, pills, copy buttons, dock circles, tags */

  /* ==========================================================================
     4. Typography Families
     ========================================================================== */
  --font-serif: 'Playfair Display', Georgia, serif;
  --font-sans: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;

  /* ==========================================================================
     5. Layout, Spacing & Motion
     ========================================================================== */
  --container-max: 1040px;
  --bento-gap-desktop: 20px;
  --bento-gap-mobile: 16px;
  --card-pad-desktop: 24px;
  --card-pad-mobile: 18px;
  --dock-clearance: 110px;             /* Bottom page padding preventing dock overlap */

  --transition-base: all 0.28s cubic-bezier(0.25, 0.8, 0.25, 1);
  --transition-fast: 0.18s cubic-bezier(0.25, 0.8, 0.25, 1);

  /* ==========================================================================
     6. Focus & Z-Index Scale
     ========================================================================== */
  --focus-ring: 2px solid var(--accent-dark);
  --focus-offset: 3px;
  --z-card: 1;
  --z-overlay: 10;
  --z-sticker: 15;
  --z-popover: 600;
  --z-modal-backdrop: 800;
  --z-toast: 900;
  --z-dock: 1000;
}
```

### Contrast Verification Summary (WCAG 2.1 AA)

| Pair | Foreground | Background | Ratio | Usage |
| :--- | :--- | :--- | :--- | :--- |
| Primary text on cards | `#1A1A1A` | `#FFFFFF` | `~17.4:1` | Headings, body copy, IGNs, Game Names, buttons |
| Muted text on cards | `#555555` | `#FFFFFF` | `~7.4:1` | Subtitles, handles, Game IDs, captions |
| Muted text on pills/subtle | `#555555` | `#F3EFE9` / `#FAF8F5` | `~6.5:1` / `~7.0:1` | Tags, secondary action labels, input wells |
| Charcoal CTA buttons | `#FFFFFF` | `#1F1F1F` | `~16.5:1` | `+ Add Game`, `+ Save Game` |
| Success pill (`✓ Copied`) | `#1E7E34` | `#EBF7EE` | `~4.7:1` | `Copy ID` confirmed state (`>= 4.5:1` AA) |
| Warm accent UI/icons | `#B28268` | `#FFFFFF` | `~3.3:1` | Progress bar fill, focus accents, icons (`>= 3:1` UI) |
| Warm accent small text | `#8C5F47` | `#FFFFFF` | `~5.4:1` | `"visit ↗"`, `"NOW PLAYING"` eyebrow (`>= 4.5:1` text) |

---

## 2. Typography & Readability Rules

### Font Pairing & Zero-FOIT Loading
1. **Display Serif (`--font-serif`):** `'Playfair Display', Georgia, serif` (weights `500`, `600`, normal & italic) — assigned to *Flow's note*, *Favorite Moments*, and *Selfie — GRWM look* editorial overlays.
2. **UI Sans-Serif (`--font-sans`):** `'Inter', system-ui, sans-serif` (weights `400`, `500`, `600`, `700`) — assigned to Hero display name, badges, social handles, Game Names, IGNs, Game IDs, buttons, tooltips, and footer labels.
3. **Loading Strategy:** Preconnect to `https://fonts.googleapis.com` and `https://fonts.gstatic.com` with `display=swap` so text renders immediately using Georgia / system-ui fallbacks with zero invisible-text flash (FOIT).

### Type Scale & Numeric Alignment

| Element | Font | Size (`clamp` / `rem`) | Weight | Line Height | Special Rules |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Display Name (`h1`)** | `--font-sans` | `clamp(1.5rem, 2.4vw, 1.875rem)` | `700` | `1.15` | `letter-spacing: -0.025em` |
| **Editorial Headings (`h2`)** | `--font-serif` | `clamp(1.5rem, 2.2vw, 1.875rem)` | `600` | `1.2` | Italic for *Flow's note*; normal for *Favorite Moments* |
| **Section Bento Headings (`h2`)** | `--font-sans` | `clamp(1.125rem, 1.5vw, 1.25rem)` | `600` | `1.3` | `letter-spacing: -0.015em` |
| **Body & Note Copy** | `--font-sans` | `0.9375rem` (`15px`) | `400` | `1.6` | Safe line length |
| **Card Titles & Game Names** | `--font-sans` | `0.9375rem` (`15px`) | `600` | `1.35` | `min-width: 0; overflow-wrap: anywhere` |
| **IGNs, Handles & Captions** | `--font-sans` | `0.8125rem` (`13px`) | `400–500` | `1.4` | `overflow-wrap: anywhere` |
| **Game IDs & Audio Timers** | `--font-sans` | `0.8125rem` (`13px`) | `500` | `1.35` | **`font-variant-numeric: tabular-nums;`** |
| **Pills, Stickers & Tooltips** | `--font-sans` | `0.75rem` (`12px`) | `500–600` | `1.25` | Crisp pill spacing |
| **Footer Wordmark** | `--font-sans` | `0.75rem` (`12px`) | `700` | `1.3` | `letter-spacing: 0.16em; text-transform: uppercase` |

- **Tabular Numerals:** `font-variant-numeric: tabular-nums` is mandatory on all **Game ID numbers** and **audio timestamps** so digits align cleanly and progress ticks never jitter.
- **360px Overflow Guard:** Every grid column, Bento card, social mini-card, and game row MUST apply `min-width: 0` and `overflow-wrap: anywhere` on dynamic text (IGNs, Game IDs, social handles).

---

## 3. Section-by-Section Layout Architecture (Top to Bottom)

### Visual Blueprint (Desktop `1024px+`, `max-width: 1040px`)

```text
          (Generous top whitespace — NO top navigation bar; pastel aura body::before)
+------------------------------------------------------------------------------+
|  [Full-Width Fade Banner — Clear Glass: Change Banner | Reset]               |
|    ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ smooth white fade ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~     |  <- ROW 1: Hero (#home)
|  Aeri / AugustFlow                                           (  Avatar  )    |
|  @augustflow  [• ✨ Welcome to my corner]                    ( 132×132  )    |
|  83 Following   11 Followers   6 Likes                                       |
|  ( [▶] NOW PLAYING  Track • Artist  ━━━━━━━━━━━━  0:00 / 3:15  ılıl  [🔊] )  |
+------------------------------------------------------------------------------+
|                                        |                                     |
|  Flow's note (#about)         [1.38fr] |  Selfie — GRWM look           [1fr] |  <- ROW 2: Equal-Height Split
|  welcome to my digital tambayan.       |  +-------------------------------+  |
|  (#music) (#stargirl) (#cozy vibes)    |  |                               |  |
|  cozy playlists, late-night games...   |  |      Portrait Photo (GRWM)    |  |
|  [Art] Listening on Apple Music [⏮▶⏭]  |  |   Selfie — GRWM look    ✨    |  |
+----------------------------------------+--+-------------------------------+--+
|  My Socials & Links (#socials)                                               |  <- ROW 3: Full-Width 3×2
|  +----------------------+  +----------------------+  +--------------------+  |
|  | IG @delmiesun  visit↗|  | Pin @anlusher  visit↗|  | TikTok      visit↗ |  |
|  +----------------------+  +----------------------+  +--------------------+  |
|  | Twitter/X      visit↗|  | Spotify        visit↗|  | GitHub      visit↗ |  |
|  +----------------------+  +----------------------+  +--------------------+  |
+------------------------------------------------------------------------------+
|  Favorite Moments (#moments)                                                 |  <- ROW 4: Full-Width 3-Col
|  Enjoy moments with besties • melt camera                                    |
|  +--------------------+  +--------------------+  +--------------------+      |
|  | [Photo 1]      ❤️  |  | [Photo 2]      😄  |  | [Photo 3]      👍  |      |
|  |   cafe catch-ups   |  |  golden hour walk  |  |  late-night vinyl  |      |
|  +--------------------+  +--------------------+  +--------------------+      |
+------------------------------------------------------------------------------+
|  Game IDs & Accounts (#games)                             [ + Add Game ]     |  <- ROW 5: Full-Width
|  Tap to copy ID or add your game                                             |
|  +------------------------------------------------------------------------+  |
|  | [ML]  Mobile Legends (ML)   AugustFlow. • 482910384 (3029)  [Copy ID]  |  |
|  | [CD]  Call of Duty (COD)    AeriFlow    • 6948201735281     [Copy ID]  |  |
|  | [RS]  Rules of Survival     August.     • 104928371         [Copy ID]  |  |
|  +------------------------------------------------------------------------+  |
+------------------------------------------------------------------------------+
|             I'M YOURS | AUGUSTFLOW  •  Made with love • @delmiesun   [icons] |  <- Footer
+------------------------------------------------------------------------------+
             ( 🏠  👤  🔗  🖼️  🎮  📷 )  <- Fixed Floating Dock (6 items, fit-content)
             (extra 110px bottom clearance so dock never obscures Footer)
```

### Responsive Breakpoints (`360px` → `640px` → `768px` → `1024px+`)

1. **Mobile Base (`360px – 767px`, `@media (max-width: 767px)`):**
   - **Container & Cards:** `width: 100%; padding: 14px 12px calc(96px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 14px;` with `border-radius: 20px` and `18px` padding on Bento cards.
   - **Navigation:** Fixed slim centered **Bottom Glass Tab Pill** (`bottom: calc(14px + env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%); background: rgba(255, 255, 255, 0.84); backdrop-filter: blur(16px) saturate(160%); border-radius: 9999px; padding: 6px 10px; gap: 6px;`) with 5 direct `44px × 44px` icon tabs (`Home`, `Music`, `Socials`, `Moments`, `Games`), `IntersectionObserver` scroll-spy (`aria-current="location"`), and `.dock-hidden` slide-down whenever `Add Game` or `Change Song` bottom sheets open.
   - **Row 1 (Hero):** Full-width top fade banner (`172px` height; `160px` on `<= 380px`) with top-right clear-glass `Change Banner` + `Reset` controls (`36px` visual, `44px` tap area), overlapping `.hero-profile-row` (`-48px`, left identity + handle + compact pill + single-row stats, right `84px` / `76px` circular avatar), and a 2-row crystal-clear Liquid Glass `NOW PLAYING` bar (`border-radius: 22px`; Row 1 `Play + Meta + Mute`, Row 2 full-width `Seek + Timer + Equalizer`).
   - **Row 2 (Bento Stack):** Stacks in single-column flow (`grid-template-columns: minmax(0, 1fr)`): *Flow's note* (compact horizontal `.flow-player` with `68px` cover + right utility/title/artist, `32`-bar waveform, 6-control playback row with synced Mute button, hidden volume slider, and `46px × 46px` `"Up next"` strip) → *Memory Book Card* (`min-height: 300px` stage, proportionally scaled `clamp(122px, 34vw, 152px)` pages, `4px` peek offset, wrapping bottom caption + `"you so pretty cute! ✨"` pill).
   - **Row 3 (My Socials & Links):** Full-width card with compact **2-column × 3-row** Bento tile grid (`grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px;`, `min-height: 66px`, `32px` icon chip, truncated `@handle`, top-right `visit ↗` / `↗` on `<= 380px`).
   - **Row 4 (Favorite Moments):** **Infinite auto-scrolling editorial carousel** (`.moments-viewport` with `2.5%` horizontal mask fade, `220px` shared track height, `10px` gap) alternating `.moment-card--narrow` (`44%`, `min-width: 156px`) and `.moment-card--wide` (`82%`) cards with vertical-scroll-safe touch swipe and `44px` effective reaction tap targets.
   - **Row 5 (Game IDs & Accounts):** Header includes `Edit` / `Done` toggle pill beside `+ Add Game`, hiding per-row trash buttons until edit mode is active; tidy 2-line rows place bold Game Name above wrapping `IGN` + `#F5F3EF` `ID Number` pill (`overflow-wrap: anywhere`) with `Copy ID` / `✓ Copied` aligned right. Clicking `+ Add Game` exits edit mode and slides up a **fixed bottom sheet** (`16px` inputs, `env(safe-area-inset-bottom)` padding, blurred scrim, body scroll lock, and `.dock-hidden`).

2. **Tablet (`768px – 1023px`, dock switch at `768px`):**
   - **Container:** `max-width: 1040px; margin-inline: auto; padding: 36px 20px 110px; display: flex; flex-direction: column; gap: 18px;`
   - **Navigation (Dock Switch at `768px`):** Switches cleanly at `768px` to the **Desktop Floating Dock** fixed bottom-center (`bottom: 24px`, `width: fit-content`, `padding: 0 16px 12px; gap: 14px;`) with spring magnification (`40px -> 80px`).
   - **Row 1 (Hero):** Full-width top fade banner (`240px` height) with overlapping `.hero-profile-row` (`-72px`) and bottom crystal-clear Liquid Glass `NOW PLAYING` pill (`9999px` radius).
   - **Row 2 (Bento Stack):** Remains a clean **1-column stack** (`grid-template-columns: 1fr`) below `1024px`, rendering the `Memory Book` card full-width below `Flow's note`.
   - **Row 3 (My Socials & Links):** Full-width card with **2 columns × 3 rows** (`repeat(2, minmax(0, 1fr))`).
   - **Row 4 (Favorite Moments):** Full-width card with the **Infinite Auto-Scroll Editorial Carousel** (`300px` shared track height, `14px` gap, `4%` horizontal mask fade, alternating `40%` narrow and `80%` wide white rounded cards).
   - **Row 5 (Game IDs & Accounts):** Full-width card; Add Game renders as an elevated white **Popover** anchored beneath `+ Add Game` (`>= 768px`), automatically releasing any mobile body scroll lock on resize across `768px`.

3. **Desktop (`>= 1024px`):**
   - **Container:** `max-width: 1040px; margin-inline: auto; padding: 48px 24px 110px; display: flex; flex-direction: column; gap: 20px;` (generous top whitespace, zero top navbar).
   - **Row 1 (Hero):** Full width (`100%`), full-width top fade banner (`240px`), overlapping identity/stats + `132px` right avatar, and bottom crystal-clear Liquid Glass `NOW PLAYING` pill.
   - **Row 2 (Equal-Height 2-Column Split):** `display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 20px; align-items: stretch;`
     - **Left (`#about` — *Flow's note*):** `display: flex; flex-direction: column; justify-content: space-between; height: 100%;` so title, subtitle, tags, short line, and Dark Ambient Glass player distribute evenly without hollow gaps.
     - **Right (`#memory-book` — *Memory Book*):** `display: flex; flex-direction: column; height: 100%;` with matte soft-slate `.notebook-stage` (`flex: 1; min-height: 360px;`) and bottom `.memory-book-footer`, sharing identical top and bottom edge heights with `#about`.
   - **Row 3 (My Socials & Links):** Full-width card (`100%`, `padding: 24px`), **3 columns × 2 rows** (`repeat(3, minmax(0, 1fr)); gap: 12px;`).
   - **Row 4 (Favorite Moments):** Full-width card (`100%`), **Infinite Auto-Scroll Editorial Carousel** (`300px` shared height, alternating `40%` narrow / `80%` wide cards, fine-pointer hover pause, and `500ms` post-drag resume).
   - **Row 5 (Game IDs & Accounts):** Full-width card (`100%`), interactive rows + elevated Add Game Popover (`box-shadow: 0 12px 36px rgba(0, 0, 0, 0.1)`).

---

## 4. Detailed Component Specifications

### 4.1 Row 1 — Full-Width Hero Card (`#home`)
- **Surface:** `position: relative; padding: 0; overflow: hidden; border-radius: 24px;` (`20px` mobile) with vertical gradient `linear-gradient(to bottom, rgba(255, 255, 255, 0.96) 0%, rgba(255, 255, 255, 0.94) 68%, rgba(255, 255, 255, 0.48) 100%)`, `backdrop-filter: blur(14px)`, `border: 1px solid rgba(255, 255, 255, 0.72)`, and soft ambient shadow so the `body::before` pastel aura visibly glows through the bottom glass player.
- **Top Full-Width Fade Banner (`.hero-banner`):**
  - Width `100%`; `240px` height on desktop (`172px` on `<= 767px`, `160px` on `<= 380px`). Uses `<img class="hero-banner__img" src="assets/images/hero-banner.jpg">` with soft neutral/beige gradient fallback on error (`.is-broken`).
  - **Multi-Stop Fade Scrim (`.hero-banner::after`):** `linear-gradient(to bottom, rgba(0, 0, 0, 0.14) 0%, rgba(255, 255, 255, 0) 30%, rgba(255, 255, 255, 0.72) 72%, rgba(255, 255, 255, 0.96) 100%)`.
  - **Top-Right Clear Glass Controls (`[data-role="banner-controls"]`, `top: 16px; right: 16px; z-index: 4;`):**
    - `Change Banner` pill & conditional `Reset` circular button (`36px` visual height, `44px × 44px` mobile hit target), clear optical glass (`linear-gradient(135deg, rgba(18, 18, 18, 0.28) 0%, rgba(255, 255, 255, 0.12) 100%)`, `blur(12px) saturate(140%)`, `1px solid rgba(255, 255, 255, 0.62)`, white text/icons with subtle text-shadow), `"Saving..."` (`aria-busy="true"`) busy state, and `BannerStore` (`get()`, `save()`, `remove()`) integration.
- **Middle Profile Header Row (`.hero-profile-row`):**
  - Overlaps fade zone (`margin-top: -72px; padding: 0 28px 20px;` desktop; `-48px; padding: 0 16px 14px;` mobile).
  - **Left Identity (`.hero-identity`):** Display name `Aeri / AugustFlow` (`clamp(1.65rem, 3.2vw, 2.35rem)`, `800`), meta row (`@augustflow` + `--bg-pill` `✨ Welcome to my corner` badge), and DB-ready stats row (`[data-stat="following"]` `83`, `[data-stat="followers"]` `11`, `[data-stat="likes"]` `6` in `tabular-nums`).
  - **Right Overlapping Avatar (`.hero-avatar-wrap`):** `132px × 132px` desktop (`84px` mobile, `76px` `<= 380px`), `border: 4px solid #FFFFFF` (`3px` mobile), `object-position: center 20%`, with `"AF"` initials fallback.
- **Bottom Crystal-Clear Liquid Glass `NOW PLAYING` Bar (`.hero-player-wrap` > `.now-playing-card.hero-player`):**
  - **Colorless Glass Surface:** `border-radius: 9999px; padding: 12px 20px;` (`border-radius: 22px; padding: 12px 14px;` 2-row stack on mobile), `background: linear-gradient(135deg, rgba(255, 255, 255, 0.34) 0%, rgba(255, 255, 255, 0.10) 48%, rgba(255, 255, 255, 0.24) 100%)`, `backdrop-filter: blur(16px) saturate(165%)` (`blur(12px) saturate(145%)` mobile), `border: 1px solid rgba(255, 255, 255, 0.82)`, optical inset rim highlights, diagonal `::before` specular sheen (`z-index: 0`), and `@supports not` `rgba(255, 255, 255, 0.86)` fallback.
  - **High-Contrast Controls (`z-index: 1`):** Glossy dark charcoal Play/Pause circle (`radial-gradient(circle at 30% 25%, #4A4A4A, #1B1B1B)`), warm bronze `#8C5E44` `NOW PLAYING` eyebrow, `#1A1A1A` bold title, `#4A4A4A` artist & `tabular-nums` timer, warm bronze `#C79A7B -> #9A6B52` progress fill over `rgba(26, 26, 26, 0.12)` rail, `#A67559` equalizer bars (paused when paused/muted or `prefers-reduced-motion: reduce`), and `#1A1A1A` Volume/Mute button (`rgba(255, 255, 255, 0.35)` hover).

### 4.2 Row 2 Left — "Flow's note" (`#about`)
- **Surface:** `background: rgba(255, 255, 255, 0.94); border: var(--border-subtle); box-shadow: var(--shadow-soft); border-radius: var(--radius-lg); padding: 24px; display: flex; flex-direction: column; justify-content: space-between; height: 100%;`
- **Header:** Expressive italic serif `<h2>` (`Flow's note`, `--font-serif`) + warm subtitle (`welcome to my digital tambayan.`).
- **Vibe Pills & Note Line:** Compact wrap-safe tags (`#music`, `#stargirl`, `#cozy vibes`) styled with `--bg-pill` and `--radius-full`, followed by `cozy playlists, late-night games, and daily snaps.`.
- **Dark Ambient Obsidian Glass Player (`.flow-player`):**
  - **Glass Container & Dynamic Glow:** `border-radius: 22px; padding: 20px; background: rgba(18, 18, 22, 0.92); border: 1px solid rgba(255, 255, 255, 0.14);` (`padding: 16px; border-radius: 20px;` on mobile), double-buffered `.flow-player__glow-a` / `.flow-player__glow-b` (`blur(48px) saturate(175%)`, `opacity: 0.52`, `0.55s` crossfade, warm radial fallback) behind a `rgba(16, 16, 20, 0.56)` `blur(24px)` scrim.
  - **Top 2-Column Layout (`168px minmax(0, 1fr)` desktop; `1fr` mobile):**
    - **Album Art (`.flow-player__art-wrap`):** `1:1` rounded cover (`18px` radius; centered `min(220px, 68%)` on mobile) with dual-`<img>` opacity crossfade (`0.4s`) and dark music-note SVG fallback.
    - **Controls & Info Panel (`.flow-player__panel`):**
      1. **Utility Row:** Status dot (`#22C55E` playing / `#F59E0B` buffering / muted gray) + `"Listening Online"` / `"Paused"` / `"Muted"` label on left; Heart/Like toggle (`#FB7185`, `profile_liked_tracks_v1`) + dark-glass `Change` pill (`rgba(255, 255, 255, 0.10)`) opening `#song-search-dialog` on right.
      2. **Track Meta:** Bold `#FFFFFF` title (`1.05rem`) + `rgba(255, 255, 255, 0.65)` artist (`0.85rem`) with `6px` crossfade on track switch.
      3. **Waveform Scrubber (`.flow-waveform`):** 44 deterministic vertical bars (`32` visible on `< 400px`) seeded from `track.id` (`#FFFFFF` played, `rgba(255, 255, 255, 0.24)` unplayed), supporting pointer-drag & keyboard (`ArrowLeft`/`ArrowRight` ±5s) seek, paired with `tabular-nums` elapsed (`0:42`) and negative remaining (`-2:18`) timestamps.
      4. **Playback Row:** Shuffle (`aria-pressed`), Previous, `48px × 48px` solid white Play/Pause (`#141416` icon), Next, and 3-state Repeat (`off` -> `all` -> `one` dot/`1` badge).
      5. **Volume Row:** Mute toggle + `--vol-pct` custom range slider (`profile_audio_volume_v1`, default `0.85`) synced bi-directionally with the Hero Card Mute button (`profile_audio_muted_v1`).
  - **Bottom `"Up next"` Queue Strip (`.flow-queue`):** Header with dynamic track count & total duration (`6 tracks · 18 min`) above a translucent rail (`rgba(255, 255, 255, 0.06)`) of `1:1` thumbnails (`overflow-x: auto` snap scroll on `< 768px`) and a single sliding glass selection lens (`.flow-queue__lens`, `0.34s` glide on hover/focus and track switch).
- **`Change Song` Search Popover / Mobile Bottom Sheet (`#song-search-dialog`):**
  - **Desktop (`>= 768px`):** Elevated white popover (`border-radius: 20px; box-shadow: var(--shadow-popover); width: 380px;`) anchored below Flow's Note.
  - **Mobile (`<= 767px`):** Fixed bottom sheet (`position: fixed; left: 0; right: 0; bottom: 0; z-index: 1100; border-radius: 24px 24px 0 0;`) with `36px × 4px` grab handle, `16px` search input (`placeholder="Search lofi, r&b, chill..."`), dimmed blurred scrim, body scroll lock, and Floating Dock auto-close.
  - **States & Persistence:** Debounced (`350ms`) Audius `GET /tracks/search`, loading skeleton rows, offline `"Unable to load online tracks right now"` + Retry button, active track green equalizer highlight (`--success-bg` / `--success-text`), `"Powered by free online audio"` footer, and `localStorage` persistence under `profile_selected_track_v1` (all API strings rendered via `.textContent`).

### 4.3 Row 2 Right — Interactive 3D Flipping Memory Book (`#memory-book`)
- **Surface:** `background: var(--bg-card); border: var(--border-subtle); box-shadow: var(--shadow-soft); border-radius: var(--radius-lg); padding: 20px; display: flex; flex-direction: column; height: 100%; position: relative;` (`20px` radius, `16px` padding on mobile).
- **Header Row:** Serif italic `Memory Book` (`<h2>`) + dynamic `X Pages` pill badge (`tabular-nums`) on left; `+ Add Photo` pill button on right (`44px` mobile hit target).
- **Inner 3D Stage (`.notebook-stage`):** `border-radius: 18px; background: radial-gradient(circle at 50% 38%, #6B7088 0%, #4E5368 100%); min-height: 360px;` (`300px` mobile), hosting a `perspective: 1500px` `.notebook-scene` and `.notebook-3d` (`170px × 242px` desktop pages; `clamp(122px, 34vw, 152px)` × `clamp(172px, 46vw, 214px)` mobile).
- **3D Leaves & Mechanics:** Matte charcoal hard cover (`#222226`, spine groove, emblem, `"Tap to open"`) shifts smoothly (`translateX(50%)`) when unfolded; each `.notebook-sheet` rotates `rotateY(-180deg)` around `left center` (`0.72s cubic-bezier(0.22, 1, 0.36, 1)`) with inner spine crease gradients, dynamic `z-index` layering, up to 3 peeking stack offsets (`6px` desktop / `4px` mobile), click/pointer-swipe (`> 40px`) / keyboard (`ArrowLeft`/`ArrowRight`/`Escape`) turning, user-photo delete buttons (`source !== 'default'`), and 4 circular stage buttons (`Cover`, `Prev`, `Next`, `+`).
- **Bottom Footer (`.memory-book-footer`):** Muted micro-caption `"Interactive Notebook • Flip to browse"` on left + soft cream `"you so pretty cute! ✨"` pill on right.
- **Add Photo Sheet (`#add-photo-dialog`) & Persistence (`window.NotebookStore`):** Desktop popover (`320px`) / mobile bottom sheet (`16px` caption input, thumbnail preview, `"Saving..."` busy state, `.dock-mobile` auto-hide), backed by `profile_memory_book_v1` (`900px`, `0.80` JPEG) with 3 pre-seeded pages and automatic flip to newly saved photos.

### 4.4 Row 3 — Full-Width "My Socials & Links" Card (`#socials`)
- **Grid Placement:** Full-width standalone Row 3 Bento card (`width: 100%`, max `1040px`, `padding: 24px`).
- **Surface:** `background: var(--bg-card); border: var(--border-subtle); box-shadow: var(--shadow-soft); border-radius: var(--radius-lg); padding: 24px;`
- **Responsive Inner Link Grid:**
  - Desktop (`>= 1024px`): `grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px;` (**3 columns × 2 rows**)
  - Tablet (`768px–1023px`): `grid-template-columns: repeat(2, minmax(0, 1fr));` (**2 columns × 3 rows**)
  - Mobile (`<= 767px`): `grid-template-columns: minmax(0, 1fr); gap: 10px;` (**1 column**, `min-height: 52px` per row)
- **6 Platform Mini-Cards (`target="_blank" rel="noopener noreferrer"`):**
  1. **Instagram** (`@delmiesun`)
  2. **Pinterest** (`@anlusher`)
  3. **TikTok** (`@tiktok`)
  4. **Twitter / X** (`@twitter/X`)
  5. **Spotify** (`@spotify.com`)
  6. **GitHub** (`@github.com`)
- **Anatomy & Micro-interaction:** Clean white mini-card (`border: var(--border-subtle); border-radius: var(--radius-md); padding: 14px 16px;`), `38px × 38px` `--bg-pill` icon chip with **inline brand SVG** (`border-radius: var(--radius-sm)`), platform name + handle, and right-aligned `visit ↗`. On hover/`:focus-visible`, card lifts `translateY(-2px)`, shifts to `--bg-subtle` with `--shadow-hover` and `--border-hover`, and `↗` nudges `(2px, -2px)`.

### 4.5 Row 4 — Full-Width "Favorite Moments" Card (`#moments`)
- **Grid Placement:** Full-width standalone Row 4 Bento card (`width: 100%`, max `1040px`).
- **Surface:** `background: var(--bg-card); border: var(--border-subtle); box-shadow: var(--shadow-soft); border-radius: var(--radius-lg); padding: 24px;`
- **Header:** Bold serif heading (`<h2>`, `Favorite Moments`, `--font-serif`) + subtitle (`Enjoy moments with besties • melt camera`, `13px`, `--text-muted`).
- **Infinite Auto-Scroll Editorial Carousel (`.moments-viewport` / `.moments-track`):**
  - **Desktop & Tablet (`>= 768px`):** Shared track height `300px`, `gap: 14px`, `4%` horizontal `mask-image` edge fade, alternating `.moment-card--narrow` (`flex: 0 0 40%`) and `.moment-card--wide` (`flex: 0 0 80%`) gliding at `~60px/sec` after a `100ms` `startDelay`.
  - **Mobile (`<= 767px`):** Shared track height `220px`, `gap: 10px`, `2.5%` edge fade, alternating `.moment-card--narrow` (`flex: 0 0 44%; min-width: 156px;`) and `.moment-card--wide` (`flex: 0 0 82%`) gliding at `~44px/sec` with `touch-action: pan-y`.
- **Moment Card Anatomy:**
  1. **Card 1 (`moment-1`):** `assets/images/moments/moment-1.jpg` | Reaction pill: `❤️` | Centered caption: `cafe catch-ups`
  2. **Card 2 (`moment-2`):** `assets/images/moments/moment-2.jpg` | Reaction pill: `😄` | Centered caption: `golden hour walk`
  3. **Card 3 (`moment-3`):** `assets/images/moments/moment-3.jpg` | Reaction pill: `👍` | Centered caption: `late-night vinyl`
- **Card Styling, Loop Parity & Interaction:**
  - Outer white card (`border-radius: 18px; padding: 10px; background: #FFFFFF; border: 1px solid rgba(0, 0, 0, 0.06); box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04); height: 100%;`).
  - Media container (`.moment-card__media`, `flex: 1; min-height: 0; border-radius: 12px; overflow: hidden;`) with `object-fit: cover` and `draggable="false"`.
  - **Parity-Safe Loop & Accessibility (`js/moments.js`):** Odd card counts pair with an inverted-width clone pass (`2 × N`) so `narrow -> wide` never collides at the wrap seam; additional loop clones fill ultra-wide viewports (`aria-hidden="true"`, inner buttons `tabindex="-1"`). Auto-scroll pauses on fine-pointer hover, `focusin`, off-screen `IntersectionObserver`, `document.hidden`, and `prefers-reduced-motion: reduce`, and resumes `500ms` after pointer drag/swipe (`dt <= 50ms` clamp).
  - **Reaction Emoji Pill (`<button type="button">`):** Anchored `bottom: 10px; right: 10px;` (`38px × 38px` visual, expanded `44px+` mobile tap area via `::after`), toggling `aria-pressed` and `@keyframes reactionPop` across all cloned instances sharing `data-moment-id`.
  - **Centered Caption (`.moment-card__caption`):** Below photo (`flex-shrink: 0; text-align: center; padding: 10px 4px 2px; font-size: 0.85rem;` desktop / `0.76rem` mobile; `#555555`; single-line ellipsis).

### 4.6 Row 5 — Full-Width "Game IDs & Accounts" Card (`#games`)
- **Grid Placement:** Full-width standalone Row 5 Bento card (`width: 100%`, max `1040px`).
- **Surface:** `background: var(--bg-card); border: var(--border-subtle); box-shadow: var(--shadow-soft); border-radius: var(--radius-lg); padding: 24px; position: relative;`
- **Header Row:**
  - Left: Title (`<h2>`, `Game IDs & Accounts`) + subtitle (`Tap to copy ID or add your game`).
  - Right: Charcoal pill CTA button `+ Add Game` (`background: var(--accent-dark)` `#1F1F1F`, `color: #FFFFFF`, `border-radius: var(--radius-full)`, `min-height: 40px`, `padding: 8px 16px`, `font-size: 0.8125rem; font-weight: 600;`, `aria-expanded="false"`, `aria-controls="add-game-dialog"`).
- **Game Account Cards List (`<ul id="game-list">`):**
  - **Default Pre-Seeded Entries (on first visit / missing or invalid `localStorage`):**
    1. **Mobile Legends (ML)** — IGN: `AugustFlow.` • ID: `482910384 (3029)`
    2. **Call of Duty (COD)** — IGN: `AeriFlow` • ID: `6948201735281`
    3. **Rules of Survival (RoS)** — IGN: `August.` • ID: `104928371`
  - **Row Anatomy (`<li class="game-row">`):**
    - Surface: `background: var(--bg-card); border: var(--border-subtle); border-radius: var(--radius-md); padding: 14px 16px; display: flex; align-items: center; justify-content: space-between; gap: 14px;` (wraps gracefully on `360px` mobile).
    - **Auto-Colored Game Badge (`42px × 42px`, `border-radius: var(--radius-sm)`):** Deterministic soft pastel tint + crisp initials/controller SVG computed safely from the game name (e.g., `ML`, `COD`, `RoS`, or first 2 initials for custom games like `VA` for Valorant) using a bounded palette of WCAG-friendly pastel backgrounds + dark legible text.
    - **Info Stack (`min-width: 0; flex: 1;`):**
      - Game Name (`font-size: 0.9375rem; font-weight: 600; color: var(--text-main); overflow-wrap: anywhere;`)
      - Account & ID line: `<span class="game-ign">` + `<span aria-hidden="true">•</span>` + `<span class="game-id">` (`font-size: 0.8125rem; color: var(--text-muted); font-variant-numeric: tabular-nums; overflow-wrap: anywhere;`)
    - **Right Actions (`display: flex; align-items: center; gap: 8px; flex-shrink: 0;`):**
      - **`Copy ID` Pill Button:** `background: var(--bg-pill); color: var(--text-main); border-radius: var(--radius-full); min-height: 38px; padding: 8px 14px; font-size: 0.8125rem; font-weight: 600;`. Clicking copies the `idNumber` and transitions immediately for `2000ms` to the soft green **`✓ Copied`** pill (`background: var(--success-bg)` `#EBF7EE`, `color: var(--success-text)` `#1E7E34`).
      - **Subtle Delete Button (for user-added entries):** `36px × 36px` (`44px` tap area) icon button (`×` / trash inline SVG) with explicit `aria-label="Remove <Game Name>"`, muted slate transitioning to gentle warm rose on hover/focus. Default seeded entries can omit delete or mark `isDefault: true` so the 3 defaults stay intact unless deleted/reset as specified.
- **Add Game Account Popover / Mobile Bottom Sheet (`#add-game-dialog`):**
  - **Desktop & Tablet (`>= 768px`):** Elevated white popover card anchored below/near `+ Add Game` (`position: absolute; top: 76px; right: 24px; width: 340px; background: var(--bg-surface-solid); border: var(--border-subtle); border-radius: var(--radius-md); box-shadow: var(--shadow-popover); padding: 20px; z-index: var(--z-popover);`).
  - **Mobile (`<= 767px`):** Fixed bottom sheet (`position: fixed; left: 0; right: 0; bottom: 0; z-index: 1100; border-radius: 24px 24px 0 0; padding: 12px 20px calc(24px + env(safe-area-inset-bottom));`) sliding smoothly (`translateY(100%) -> translateY(0)`) over a subtle blurred scrim (`rgba(26, 26, 26, 0.25)`), complete with a centered `36px × 4px` grab handle bar at the top, `16px` input font size, and body scroll lock while open.
  - **Form Controls (3 validated inputs):**
    1. `Game Name` — `<input required maxlength="50" placeholder="Valorant / ML / COD">`
    2. `Account Name` — `<input required maxlength="50" placeholder="Your IGN">`
    3. `ID Number` — `<input required maxlength="50" placeholder="123456789">`
  - **Buttons & Dismissal:**
    - Header Close button (`×`, `aria-label="Close Add Game form"`).
    - Full-width charcoal `+ Save Game` submit button (`background: var(--accent-dark)` `#1F1F1F`, `color: #FFFFFF`, `border-radius: var(--radius-full)`, `min-height: 44px`).
    - Closes on `×` click, `Escape` key, outside click, or successful save, and returns focus cleanly to the `+ Add Game` button.
- **Persistence & XSS Safety (`js/games.js`):**
  - Storage key: `profile_game_accounts_v1`.
  - Strictly builds DOM nodes with `document.createElement()` and populates user strings solely via `.textContent` — **never** `innerHTML` — preventing XSS payloads (`<script>`, `<img onerror>`) from executing.

### 4.7 Footer & Vanilla JS Floating Dock (`#floating-dock`)
- **Minimal Footer (`<footer>`):**
  - Full-width clean white card (`border-radius: var(--radius-lg); padding: 20px 24px;`), displaying `I'M YOURS | AUGUSTFLOW`, `Made with love • @delmiesun`, and compact circular social icon links (`Instagram`, `Pinterest`, `Spotify`, `GitHub`) with `aria-label` and `rel="noopener noreferrer"`.
  - Main wrapper reserves `padding-bottom: 110px` (`--dock-clearance`) so the fixed Floating Dock never covers footer text or links.
- **Vanilla JS Floating Dock (`js/floating-dock.js`):**
  - **Sole Primary Navigation:** `<nav id="floating-dock" aria-label="Primary Navigation">` powered by a single `DOCK_ITEMS` array of 6 items (`Home` `#home`, `About` `#about`, `Socials` `#socials`, `Moments` `#moments`, `Games` `#games`, and external `Instagram` `https://instagram.com/delmiesun`), all using standardized inline `<svg>` icons (`stroke="currentColor"`, `stroke-width="1.75"`, `aria-hidden="true"`).
  - **Desktop (`>= 768px`):** Fixed bottom-center translucent capsule (`bottom: 24px; left: 50%; transform: translateX(-50%); width: fit-content; height: 64px; padding: 0 16px 12px; gap: 14px; border-radius: 20px; background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(12px); border: var(--border-subtle); box-shadow: var(--shadow-pill);`).
    - `requestAnimationFrame` spring magnification (`mass: 0.1`, `stiffness: 150`, `damping: 12`, clamped `dt`): `40px → 80px` container circle and `20px → 40px` icon size within `±150px` pointer proximity, automatically pausing `rAF` once settled (`< 0.1px` / `< 0.1` velocity).
    - Centered hover/focus tooltip pills (`font-size: 12px`, `white-space: nowrap`, `#FFFFFF` card surface with `--border-subtle`).
  - **Mobile (`<= 767px`):** Fixed bottom-right `48px × 48px` circular toggle button (`bottom: calc(20px + env(safe-area-inset-bottom)); right: 16px; z-index: 1000; aria-expanded`) — white circle with menu icon when closed, transitioning to charcoal (`#1F1F1F`) with white `×` icon when open. Reveals a `50ms` bottom-up staggered stack of 6 `44px × 44px` glassmorphic icon circles (`Home`, `About`, `Socials`, `Moments`, `Games`, `Instagram`) that auto-closes on link tap, outside tap, `Escape`, or opening the `Add Game` bottom sheet.
  - **Breakpoint Sync & No-JS Fallback:** Crossing `768px` resets inline magnification styles and closes any open mobile stack; `<noscript>` provides a static accessible bottom pill bar.

---

## 5. Interactive States, Fallbacks & Accessibility

### Interactive State Matrix

| Element | Default | Hover | Active / Feedback | Focus-Visible |
| :--- | :--- | :--- | :--- | :--- |
| **Floating Dock Icons** | `--bg-pill` (`40px`), `--text-main` | Spring `40px → 80px` + tooltip | Smooth scroll; mobile `aria-expanded` | `2px solid #1F1F1F`, `offset: 3px` |
| **Social Mini-Cards** | `--bg-card`, `--border-subtle` | `translateY(-2px)`, `--bg-subtle`, `↗` nudge | `translateY(0)` press | `2px solid #1F1F1F`, `offset: 2px` |
| **Reaction Emoji Pills** | Frosted `#FFFFFF` pill | `scale(1.06)` | `reactionPop` subtle bounce, `aria-pressed` | `2px solid #1F1F1F`, `offset: 2px` |
| **Game `Copy ID` Pill** | `--bg-pill`, `--text-main` | Slight tint + `--border-hover` | `2s` green **`✓ Copied`** (`#EBF7EE` / `#1E7E34`) | `2px solid #1F1F1F`, `offset: 2px` |
| **`+ Add Game` / `+ Save Game`** | Solid `#1F1F1F`, `#FFFFFF` text | `#333333`, `translateY(-1px)` | Opens Popover/Modal or saves entry | `2px solid #1F1F1F`, `offset: 3px` |
| **Audio Controls (Hero & Mini)** | `--accent-dark` circle / subtle icon / `Change` pill | `scale(1.05)` / `--bg-pill` | `aria-pressed="true"`, synced equalizer pulse, Mute slash state (`#EBF7EE` active search row) | `2px solid #8C5F47`, `offset: 3px` |

### Graceful Fallbacks & Reduced Motion
- **Broken Images (`.is-broken`):** Missing `profile.jpg` / `selfie.jpg` renders centered `"AF"` initials on `--bg-pill` / `--bg-subtle`; missing `hero-banner.jpg`, `album-art.jpg`, or `moments/` hides the broken `<img>` cleanly via CSS (`opacity: 0; visibility: hidden;`) over the soft beige `--bg-subtle` / `--bg-pill` gradient with centered minimalist SVG (`CLS = 0`).
- **Banner Storage & Quota Fallback (`js/storage.js`):** Corrupted JSON in `profile_custom_banner_v1` clears gracefully back to `{ url: null, source: "default", updatedAt: null }`; `QuotaExceededError` during save still provides a live session banner preview paired with a readable warning toast.
- **Clipboard Fallback:** If `navigator.clipboard.writeText()` rejects or is absent, falls back to `document.execCommand('copy')`; if both fail, selects the text/ID and announces a readable toast (`"Select & press Ctrl+C to copy"`).
- **Corrupted Storage Recovery:** `JSON.parse` wrapped in `try/catch` + schema validation inside `js/games.js`; invalid payloads automatically reset to the 3 pre-seeded default games without console errors.
- **Reduced Motion (`@media (prefers-reduced-motion: reduce)`):** Sets `animation-duration` and `transition-duration` to `0.01ms`, forces `scroll-behavior: auto`, cancels hover lifts/reaction bounces, and disables Floating Dock spring scaling and stagger delays.
