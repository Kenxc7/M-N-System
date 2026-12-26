# M&N Card — The Mark of Connection

A zero-dependency digital profile and social links card crafted for NFC tap and QR code sharing, built with pure Vanilla HTML5, CSS3, and ES6+ JavaScript. Designed around optical glassmorphism, smooth micro-interactions, and a decoupled storage layer ready to plug into a backend later.

> **Current Status:** **Method 2 Supabase-ready build (`v2.36`).** Ships with full PostgreSQL + RLS migration, 3 Deno Edge Functions, `login.html`, `admin.html`, and `Claim your card` onboarding — while continuing to fall back cleanly to local `localStorage` demo mode until you configure `js/config.js`. See [supabase/SETUP.md](./supabase/SETUP.md) for exact setup commands.

---

## Live Demo & Preview

- **GitHub Pages:** https://Kenxc7.github.io/mn-card/
- **Repository:** https://github.com/Kenxc7/mn-card
- **Simulate an NFC / QR card scan:** Append `?scan=1` to the URL (for example, `index.html?scan=1`) to trigger the visit counter override and remove the `scan` parameter cleanly afterward. The visit tracker also recognizes `?src=card`, `?src=nfc`, and `?src=qr` as card scans (while respecting session and 30-minute cooldown limits when `scan=1` is not passed).

<!--
Optional Preview Screenshots (add files under assets/images/screenshots/ before uncommenting):
![Desktop Light Mode - Pastel Aura](assets/images/screenshots/desktop-pastel-aura.png)
![Desktop Dark Mode - Midnight Velvet](assets/images/screenshots/desktop-midnight-velvet.png)
![Mobile Layout & Bottom Sheet](assets/images/screenshots/mobile-preview.png)
-->

---

## Key Features

- **4 Switchable Themes (`v2.11`):** *Pastel Aura* (default), *Midnight Velvet* (dark mode), *Matcha Cream*, and *Rose Quartz*, driven by CSS custom properties with zero-FOUC theme hydration inside `<head>` and a `Theme Orb` trigger inside the Floating Dock.
- **Full-Card Atmospheric Wash Hero & Engagement Stats (`v2.6`, `v2.17`, `v2.18`):** Edge-free full-card banner fade with customizable photo upload/crop/reset, editable identity & avatar, crystal-clear liquid glass `NOW PLAYING` bar, and a **Visits · Followers · Likes** bar with NFC/QR scan tracking.
- **Flow's Note & Multi-Source Music Player (`v2.7`, `v2.16`):** Clean note card housing a Dark Ambient Obsidian Glass player synced via a single shared HTML5 `<audio>` engine with the Hero bar. Switch between **Full Songs** (Audius), **Top Hits · 30s** (iTunes Search), and **Live Radio** (Radio Browser 24/7 HTTPS streams).
- **Memory Book 3D Flipping Notebook (`v2.9`, `v2.24`, `v2.28`–`v2.31`):** Interactive hardcover notebook featuring a live profile-synced cover eyebrow, optical centering, full-bleed spine & pages, editable per-spread left-page diary notes (`#notebook-note-modal`), `+ Add Photo` with validation, and a `0.5x` slow-mo **Focus Mode** (`#notebook-focus-overlay`) with background blur and reverse-flip closing.
- **Editable Socials & Links (`v2.14`, `v2.27`, `v2.34`):** Add, edit, reorder (`↑`/`↓`), and delete link tiles with strict URL scheme validation (`https:`, `http:`, `mailto:`). Includes a searchable frosted-glass platform combobox (`role="combobox"` / `role="listbox"`) with 14 inline SVG brand logo squircles that adapt cleanly to light and dark themes.
- **Favorite Moments Carousel & Lightbox (`v2.10`, `v2.12`, `v2.33`, `v2.33.1`):** Alternating `40% / 80%` infinite auto-scroll gallery with pause-on-hover, an uncropped full-view **Photo Lightbox** (`#moment-lightbox`, `object-fit: contain`, date added metadata, arrows/swipe/keyboard nav), and an arrowless Edit Mode horizontal scroller (native touch swipe, desktop edge-hover auto-scroll, click-drag, wheel assist, thin scrollbar).
- **Game IDs & Accounts Directory (`v2.19`, `v2.20`):** Smart PH game presets with 14 real local logo icons, dynamic per-game fields, searchable frosted-glass combobox, one-tap Copy buttons, and Add / Edit / Delete / Reorder controls.
- **Universal Photo Crop, Zoom & Angle Adjuster (`v2.15`, `v2.22`, `v2.23`):** Zero-dependency HTML5 `<canvas>` cropper modal (`#crop-modal`) shared across Hero Banner, Profile Avatar, Favorite Moments, and Memory Book uploads — complete with aspect presets, zoom, rotate, flip, and full-height mobile bottom sheet behavior.
- **Thumb-First Mobile UX & Floating Dock (`v2.8`, `v2.21`, `v2.32`):** Sole primary navigation dock featuring desktop `requestAnimationFrame` spring magnification (5 section links + `Theme Orb`) and a mobile bottom glass pill with GPU-only thumb-scrub wave magnification, tap bounce, and sliding scroll-spy indicator.
- **Branded Hybrid Glass Loading System (`v2.13`, `v2.27`):** Lightweight inline `M&N Card` Breathing Aura curtain, `2px` hairline progress bar, blur-up images, and slow/offline connection retry pill.
- **Accessible & Motion-Safe:** WCAG AA contrast targets, `≥ 44px` mobile tap targets, `16px` mobile form inputs (preventing iOS Safari auto-zoom), keyboard navigation (`Escape`, arrows, `Enter`/`Space`), `env(safe-area-inset-bottom)` support, and `@media (prefers-reduced-motion: reduce)` fallbacks.

See [plan.md](./plan.md) and [design.md](./design.md) for the full changelog (`v2.6`–`v2.34`) and architectural specifications.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Markup | Pure Semantic HTML5 (single entry point: `index.html`) |
| Styling | Vanilla CSS3 (Custom Properties, Grid, Flexbox, 3D Transforms, Backdrop Filter) |
| Logic | Vanilla ES6+ JavaScript (13 modular IIFE files, zero bundler/build step) |
| Typography | Google Fonts (`Playfair Display` & `Inter`) with system serif/sans fallbacks |
| Icons & Media | Inline SVGs, local SVG/JPG assets, HTML5 `<canvas>` cropper/compression |
| Client Persistence | Browser `localStorage` & `sessionStorage` via decoupled `window.*Store` adapters |
| Audio / Radio APIs | Audius (`api.audius.co/v1`), iTunes Search (`itunes.apple.com/search`), Radio Browser mirrors (`de1` / `nl1` / `at1.api.radio-browser.info`) |
| Dependencies | **None** (no React, Tailwind, npm packages, or icon CDNs) |

---

## Project Structure

```text
M&N System/
├── .nojekyll                        # Disables Jekyll processing on GitHub Pages
├── index.html                       # Main page markup, modals/overlays, & critical loader CSS
├── plan.md                          # Feature roadmap, schema notes, & full changelog (v2.34)
├── design.md                        # Visual system, layout specs, & motion documentation (v2.34)
├── css/
│   └── style.css                    # All theme tokens, glassmorphism, 3D notebook, & responsive rules
├── js/
│   ├── cropper.js                   # Reusable Canvas photo crop/zoom/rotate/flip modal
│   ├── floating-dock.js             # Desktop spring dock & mobile thumb-scrub glass pill
│   ├── games.js                     # Game IDs directory, 14 PH presets, & searchable combobox
│   ├── loader.js                    # Loading curtain controller, blur-up images, & retry pill
│   ├── main.js                      # Hero banner upload, cropper handoff, & reset controls
│   ├── moments.js                   # Favorite Moments carousel, Edit Mode scroll, & lightbox
│   ├── music.js                     # Shared <audio> engine syncing Hero bar & Flow's note player
│   ├── notebook.js                  # 3D Memory Book, diary notes modal, & Focus Mode FLIP animation
│   ├── profile.js                   # Profile/Flow's note/avatar editor & mn:profile-updated event
│   ├── socials.js                   # Editable Socials grid & searchable SVG brand combobox
│   ├── stats.js                     # Visits · Followers · Likes bar & scan-aware visit tracking
│   ├── storage.js                   # Decoupled async storage layer (9 window.*Store adapters)
│   └── theme.js                     # 4-theme switcher & instant preference persistence
└── assets/
    ├── icons/                       # 16 local UI & social SVG icons
    └── images/
        ├── album-art.jpg            # Default music artwork
        ├── hero-banner.jpg          # Default hero banner background
        ├── profile.jpg              # Default profile avatar
        ├── selfie.jpg               # Default Memory Book photo
        ├── games/                   # 14 lowercase game logo JPGs (mlbb, codm, valorant, etc.)
        └── moments/                 # 3 default Favorite Moments JPGs (moment-1..3.jpg)
```

### JavaScript Module Overview

| Module | Responsibility |
| --- | --- |
| `js/storage.js` | Single source of truth for client persistence; exposes all 9 async `window.*Store` adapters. |
| `js/theme.js` | Manages the 4 visual themes and syncs `document.documentElement.dataset.theme`. |
| `js/loader.js` | Exposes `window.AppLoader`, drives the breathing aura curtain, progress bar, and offline/slow pill. |
| `js/cropper.js` | Exposes `window.ImageCropper.open(fileOrDataUrl, options)` returning a cropped image blob/file. |
| `js/main.js` | Handles Hero banner selection, cropper integration, busy state, and reset actions. |
| `js/profile.js` | Opens `#profile-modal`, edits display name/handle/bio/tags/avatar, dispatches `mn:profile-updated`, and updates `<title>`. |
| `js/stats.js` | Formats compact counts, triggers `StatsStore.recordVisit()`, and toggles Follow/Like states. |
| `js/music.js` | Connects Audius, iTunes Search, and Radio Browser through one HTML5 `<audio>` instance. |
| `js/notebook.js` | Renders the 3D Memory Book, syncs `[data-notebook-eyebrow]`, edits diary notes, and animates Focus Mode. |
| `js/socials.js` | Renders `#socials` tiles, Edit/Reorder mode, `#social-modal`, and 14 inline SVG brand squircles. |
| `js/moments.js` | Powers the infinite `40% / 80%` carousel, arrowless Edit Mode scrolling, `#moment-modal`, and `#moment-lightbox`. |
| `js/games.js` | Powers `#games` accounts, quick-pick PH presets, local game logos, Copy buttons, and `#game-modal`. |
| `js/floating-dock.js` | Builds the 5-link + `Theme Orb` dock for desktop hover magnification and mobile touch scrubbing. |

---

## Getting Started (Local Preview)

Because this project has **no build step or dependencies**, you can preview it immediately:

1. **Direct open:** Double-click `index.html` in your file explorer (works for most UI features; a local server is recommended for clean URL query testing and audio API behavior).
2. **VS Code Live Server:** Open the folder in VS Code and click **Go Live** (serves at `http://127.0.0.1:5500/`).
3. **Python static server:** Run inside the project root:
   ```bash
   python -m http.server 8000
   ```
   Then open `http://localhost:8000/` in your browser.

---

## Storage Adapters & Database Readiness

UI modules do **not** read or write `localStorage` directly — all data flows through 9 async adapters exported on `window` in [`js/storage.js`](./js/storage.js), making future migration to Supabase/PostgreSQL straightforward.

| Adapter | Storage Key(s) | Scope |
| --- | --- | --- |
| `window.BannerStore` | `profile_custom_banner_v1` | `localStorage` |
| `window.NotebookStore` | `profile_memory_book_v1` | `localStorage` |
| `window.ThemeStore` | `profile_theme_v1` | `localStorage` |
| `window.MomentsStore` | `profile_moments_v1` | `localStorage` |
| `window.ProfileStore` | `profile_identity_v1` | `localStorage` |
| `window.SocialsStore` | `profile_socials_v1` | `localStorage` |
| `window.GamesStore` | `profile_game_accounts_v1` | `localStorage` |
| `window.StatsStore` | `profile_stats_v1`<br>`mn_visit_counted_session_v1` | `localStorage`<br>`sessionStorage` (30-min cooldown) |
| `window.AudioStore` | `profile_selected_track_v1`<br>`profile_liked_tracks_v1`<br>`profile_audio_volume_v1`<br>`profile_audio_muted_v1`<br>`profile_audio_source_v1` | `localStorage` |

### Owner-Auth Hooks

Edit controls are grouped under `data-role` attributes so a future auth layer can hide them cleanly for public visitors without rewriting UI markup:

- `data-role="banner-controls"` (`index.html`)
- `data-role="profile-controls"` (`index.html` — Hero edit button, avatar badge, Flow's note edit button)
- `data-role="socials-controls"` (`index.html`)
- `data-role="moments-controls"` (`index.html`)
- `data-role="games-controls"` (`index.html`)
- `data-role="notebook-controls"` (rendered dynamically in `js/notebook.js`)

In addition, `StatsStore.recordVisit()` checks `window.AppAuth?.isOwner === true` so logged-in owners editing their own card will not inflate visit counts once authentication is added.

---

## Deploying to GitHub Pages (Free Static Hosting)

1. Push the repository to GitHub (the included `.nojekyll` file ensures all files/folders serve cleanly without Jekyll interference).
2. Open your repository **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**, select branch **`main`** and folder **`/ (root)`**, then click **Save**.
4. Wait ~1–2 minutes for GitHub Pages to publish at `https://<your-username>.github.io/<repo-name>/`.

**Static-hosting tips:**
- Keep all asset links **relative** (`css/style.css`, `js/music.js`, `assets/images/...`) so the site works under subpath URLs like `/<repo-name>/`.
- Keep asset filenames **exact lowercase** — Linux hosts (including GitHub Pages) are case-sensitive.
- Use query-string routing (e.g., `?u=<slug>`) for future multi-profile cards so static hosts do not return `404` on nested paths.

---

## Known Notes & HTTPS Behavior

- **Live Radio mixed-content limits:** When hosted over HTTPS (such as GitHub Pages), browsers block legacy `http://` audio stream URLs inside the **Live Radio** tab. Only HTTPS-capable streams will play reliably in production.
- **Browser `localStorage` capacity:** Uploaded images are resized/compressed via HTML5 `<canvas>` before saving, but browser storage quotas are still limited (typically ~5–10 MB per origin). Very large or numerous uploads may hit `QuotaExceededError`.
- **No cross-device sync yet:** Because storage is client-side only, changes made on one device or browser will not appear on another until a backend database is wired up.
- **Missing logo asset (`assets/images/mn-logo.jpg`):** `index.html` currently references `assets/images/mn-logo.jpg` for the favicon, Apple Touch Icon, Open Graph share preview (`og:image`), and the loading curtain emblem. That image file is **not present in this repository yet**; the loading curtain safely falls back to the built-in `M&N CARD` HTML wordmark until you upload `assets/images/mn-logo.jpg`.

---

## Contributing & Roadmap

### Collaborator Guidelines
- Preserve zero runtime dependencies (Pure Vanilla HTML5, CSS3, ES6+ JS).
- Keep all DOM writes for user/API strings strictly on `textContent` (never raw `innerHTML`) and validate external URLs.
- Route every data read/write through the `window.*Store` adapters in [`js/storage.js`](./js/storage.js).
- Test both light and dark themes (`Pastel Aura`, `Midnight Velvet`, `Matcha Cream`, `Rose Quartz`) across `360px`–`1440px` viewports with `0px` horizontal overflow.
- **Never commit** private personal photos, `.env` files, API secrets, or Supabase `service_role` keys to this repository.

### Planned Roadmap (Not Yet Implemented)
- **Supabase Backend Integration:** Connect `window.*Store` adapters to PostgreSQL with Row-Level Security (RLS), Supabase Auth, Storage buckets for uploaded images, and Edge Functions / RPCs for atomic visit/like/follow counts.
- **Multi-User Routing (`?u=slug`):** Serve distinct public profile cards dynamically from a single static deployment.
- **Owner Auth & Management Pages:** Add `login.html` and `admin.html` gated by `window.AppAuth`, automatically hiding `data-role="*-controls"` for public visitors.
- **Method 2 Claim Code Onboarding:** Allow recipients of pre-made NFC/QR cards to claim and customize their own card securely with a one-time claim code.

---

## Official Links & License

- **Official Facebook Page:** [M&N Card on Facebook](https://www.facebook.com/profile.php?id=61596858306428)
- **Architecture & Design Docs:** [plan.md](./plan.md) · [design.md](./design.md)

© 2026 **M&N Card** — All rights reserved.  
Third-party platform names, brand icons, and game logos belong to their respective owners and are used solely to identify user links and gaming accounts.
