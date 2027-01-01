# M&N Card — Method 2 Supabase Setup Guide

Follow these steps to connect your pure Vanilla HTML/CSS/JS frontend to **Supabase** (Auth, PostgreSQL + RLS, Storage, and Edge Functions) for **Method 2 (Pre-Made Card + One-Time Claim Code)**.

> **Security reminder:** Only put `SUPABASE_URL`, `SUPABASE_ANON_KEY` (publishable/anon key), and optional `SITE_BASE_URL` / `DEFAULT_SHOWCASE_SLUG` in `js/config.js`. **Never** commit `SUPABASE_SERVICE_ROLE_KEY` or `CLAIM_CODE_PEPPER` to frontend files or git.

---

## 1. Run the Database Migration & Storage Setup

1. Open your **Supabase Dashboard → SQL Editor → New query**.
2. Paste the full contents of [`migrations/001_method2_schema.sql`](./migrations/001_method2_schema.sql) and click **Run**.
3. Verify in **Table Editor** that these tables exist with RLS enabled:
   - `profiles`, `card_claims` (0 client policies), `socials`, `moments`, `notebook_pages`, `game_accounts`, `audio_preferences`, `admin_audit_logs`.
4. Verify in **Storage** that the public bucket **`mn-media`** exists.

---

## 2. Create & Promote Your First Admin Account

1. Go to **Supabase Dashboard → Authentication → Users → Add user → Create new user**.
2. Enter your admin email and strong password (check **Auto Confirm User**).
3. Copy the newly created user's **UUID**.
4. In **SQL Editor**, run:

```sql
INSERT INTO public.profiles (user_id, slug, display_name, handle, role, status, claimed_at)
VALUES (
  '<PASTE-YOUR-AUTH-USER-UUID>',
  'mn-admin',
  'M&N Admin',
  '@mnadmin',
  'admin',
  'active',
  now()
)
ON CONFLICT (slug) DO UPDATE
  SET user_id = EXCLUDED.user_id,
      role = 'admin',
      status = 'active',
      claimed_at = COALESCE(public.profiles.claimed_at, now());
```

---

## 3. Configure Secrets & Deploy Edge Functions

Install or login with the Supabase CLI, link your project, set secrets, and deploy all 3 Edge Functions:

```bash
# 1. Login & link your project (find <project-ref> in Project Settings → General)
npx supabase login
npx supabase link --project-ref <YOUR-PROJECT-REF>

# 2. Set server-only secrets (generate a long random string for CLAIM_CODE_PEPPER)
npx supabase secrets set CLAIM_CODE_PEPPER="<LONG-RANDOM-SECRET>"
npx supabase secrets set AUTO_CONFIRM_CLAIM_EMAIL="true"

# Lock CORS to your live domain(s) before going live (comma-separated, no trailing slash)
npx supabase secrets set ALLOWED_ORIGINS="https://kenxc7.github.io,http://127.0.0.1:5500,http://localhost:8000"

# 3. Deploy all 3 Edge Functions
npx supabase functions deploy admin-create-card
npx supabase functions deploy claim-card --no-verify-jwt
npx supabase functions deploy admin-card-actions
```

> **Why `--no-verify-jwt` on `claim-card`?** Unauthenticated buyers who tap an unclaimed NFC/QR card do not have a JWT yet — `claim-card` validates the one-time Claim Code hash with lockout rate limiting and creates their account atomically on the server. `admin-create-card` and `admin-card-actions` verify both the caller's JWT and `profiles.role === 'admin'`.

---

## 4. Configure Redirect URLs for Password Recovery

In **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL:** `https://<your-username>.github.io/mn-card/` (or your custom domain)
- **Additional Redirect URLs:**
  - `https://<your-username>.github.io/mn-card/login.html`
  - `http://127.0.0.1:5500/login.html`
  - `http://localhost:8000/login.html`

---

## 5. Update Frontend Config (`js/config.js`)

Open `js/config.js` and fill in your **public** Supabase values (from **Project Settings → API**):

```js
window.MN_CONFIG = {
  SUPABASE_URL: 'https://<YOUR-PROJECT-REF>.supabase.co',
  SUPABASE_ANON_KEY: '<YOUR-PUBLIC-ANON-OR-PUBLISHABLE-KEY>',
  SITE_BASE_URL: 'https://kenxc7.github.io/mn-card/', // optional; auto-detects folder path if empty
  DEFAULT_SHOWCASE_SLUG: '', // optional slug loaded when visiting index.html with no ?u=
};
```

> While `SUPABASE_URL` or `SUPABASE_ANON_KEY` remain blank/placeholders, `index.html` safely falls back to local `localStorage` demo mode with zero console errors, while `login.html` and `admin.html` display a setup banner.

---

## 6. Test the End-to-End Flow

1. Open `login.html`, sign in with your admin email & password → you will land on `admin.html`.
2. Click **`+ Create Card Slot`** → create `mn-001` (or a batch `mn-001` to `mn-003`).
3. **Save, Export CSV, or Print Slips** immediately — plain codes (`MN-XXXX-XXXX`) are shown **only once**.
4. Open `index.html?u=mn-001` in an incognito window → confirm you see **`Claim your card`**.
5. Enter the one-time Claim Code, Display Name, Email, and Password → click **`Claim & Activate Card`**.
6. You are signed in immediately in Edit Mode (`data-mode="edit"`) and the Memory Book cover updates to your Display Name.
7. Open `index.html?u=mn-001` again in a fresh incognito window → confirm you see the public read-only view (`data-mode="view"`) with all edit controls hidden and the visit counter incremented via `increment_card_visit`.

> **NFC / QR Encoding Rule:** ALWAYS encode ONLY `https://<your-domain>/mn-card/?u=<slug>` onto physical NFC tags or QR stickers. **Never** put a Claim Code in the URL.

---

## 7. v2.45.1 — Owner Edit via Default Supabase Magic Link (Zero Custom SMTP)

No new SQL migrations or database tables are required. Complete these steps to enable one-tap Magic Link owner editing on live `?u=<slug>` cards (with optional 6-digit OTP fallback):

1. **Allow Redirect URLs:**
   - Open **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**.
   - Add `https://kenxc7.github.io/M-N-System/**` (and your local dev URL if testing locally, e.g. `http://127.0.0.1:5500/**`).

2. **Deploy the Edge Function:**
   ```bash
   npx supabase functions deploy request-edit-otp --no-verify-jwt
   ```
   > **Why `flowType: "implicit"` & `--no-verify-jwt`?** Unauthenticated owners requesting an edit link do not hold a JWT yet, and Edge Functions have no browser `localStorage` PKCE verifier. Using `flowType: "implicit"` ensures the emailed Magic Link opens seamlessly in any browser or email app. `emailRedirectTo` is validated strictly server-side against `ALLOWED_ORIGINS` / `SITE_BASE_URL` and always returns the same generic `200` message to prevent email enumeration.

3. **Optional Later Upgrade (6-Digit OTP Fallback + Custom SMTP):**
   - To activate the collapsed **`Have a 6-digit code instead?`** option with reliable inbox delivery, connect **Resend** or **Brevo** under **Authentication → SMTP Settings**, then include **`{{ .Token }}`** inside **Authentication → Email Templates → Magic Link**:
     ```html
     <p>Or enter your 6-digit M&amp;N Card edit code:</p>
     <h2 style="letter-spacing: 6px;">{{ .Token }}</h2>
     ```
