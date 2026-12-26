-- ============================================================================
-- M&N Card — Method 2 (Pre-Made Card + One-Time Claim Code)
-- Migration: 001_method2_schema.sql
-- Idempotent PostgreSQL schema, RLS policies, triggers, RPC, and Storage rules.
--
-- Core Architecture Rule:
--   profiles.id != auth.uid()
--   Unclaimed NFC/QR card slots exist BEFORE any owner signs up.
--   Ownership checks ALWAYS compare profiles.user_id = auth.uid().
--
-- Bootstrap First Admin (run AFTER creating your user in Supabase Auth Dashboard):
--   INSERT INTO public.profiles (user_id, slug, display_name, handle, role, status, claimed_at)
--   VALUES (
--     '<YOUR-AUTH-USER-UUID>',
--     'mn-admin',
--     'M&N Admin',
--     '@mnadmin',
--     'admin',
--     'active',
--     now()
--   )
--   ON CONFLICT (slug) DO UPDATE
--     SET user_id = EXCLUDED.user_id,
--         role = 'admin',
--         status = 'active',
--         claimed_at = COALESCE(public.profiles.claimed_at, now());
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Core Tables
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$'),
  display_name text NOT NULL DEFAULT 'M&N Card',
  handle text NOT NULL DEFAULT '@mncard',
  welcome_badge text NOT NULL DEFAULT '',
  note_heading text NOT NULL DEFAULT 'Flow''s note',
  note_subtitle text NOT NULL DEFAULT 'welcome to my digital tambayan.',
  note_bio text NOT NULL DEFAULT '',
  note_tags text[] NOT NULL DEFAULT ARRAY['#music', '#stargirl', '#cozy vibes'],
  banner_url text,
  avatar_url text,
  theme_id text NOT NULL DEFAULT 'pastel-aura'
    CHECK (theme_id IN ('pastel-aura', 'midnight-velvet', 'matcha-cream', 'rose-quartz')),
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  status text NOT NULL DEFAULT 'unclaimed' CHECK (status IN ('unclaimed', 'active', 'suspended')),
  is_verified boolean NOT NULL DEFAULT false,
  visits_count integer NOT NULL DEFAULT 0 CHECK (visits_count >= 0),
  followers_count integer NOT NULL DEFAULT 0 CHECK (followers_count >= 0),
  likes_count integer NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_slug ON public.profiles(slug);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_status_created ON public.profiles(status, created_at DESC);

-- Private table: RLS enabled with ZERO client policies (Edge Functions service_role only)
CREATE TABLE IF NOT EXISTS public.card_claims (
  profile_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  claim_code_hash text,
  claim_code_salt text,
  failed_attempts integer NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
  locked_until timestamptz,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.socials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  platform text NOT NULL DEFAULT 'website',
  label text NOT NULL,
  handle text NOT NULL DEFAULT '',
  url text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_socials_profile_order ON public.socials(profile_id, sort_order ASC);

CREATE TABLE IF NOT EXISTS public.moments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  caption text NOT NULL,
  reaction text NOT NULL DEFAULT '❤️',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_moments_profile_order ON public.moments(profile_id, sort_order ASC, created_at ASC);

CREATE TABLE IF NOT EXISTS public.notebook_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  caption text NOT NULL DEFAULT 'Memory snapshot',
  note_label text NOT NULL DEFAULT '',
  note_text text NOT NULL DEFAULT '',
  sticker text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notebook_profile_order ON public.notebook_pages(profile_id, sort_order ASC, created_at ASC);

CREATE TABLE IF NOT EXISTS public.game_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  game_key text NOT NULL DEFAULT 'custom',
  game_name text NOT NULL,
  ign text NOT NULL DEFAULT '',
  game_id_number text NOT NULL DEFAULT '',
  extra_fields jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_games_profile_order ON public.game_accounts(profile_id, sort_order ASC);

CREATE TABLE IF NOT EXISTS public.audio_preferences (
  profile_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  default_track_json jsonb,
  last_source text DEFAULT 'audius' CHECK (last_source IN ('audius', 'itunes', 'radio')),
  muted_default boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  target_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.admin_audit_logs(created_at DESC);

-- ----------------------------------------------------------------------------
-- 2. Helper Functions & Triggers
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE user_id = auth.uid()
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.owns_profile(target_profile_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = target_profile_id
      AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Prevent non-admin authenticated users from escalating privileges or altering
-- printed NFC/QR slugs, ownership links, verification flags, or claim timestamps.
CREATE OR REPLACE FUNCTION public.protect_profile_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow server-side service_role Edge Functions and direct DB admin sessions
  IF COALESCE(auth.role(), '') = 'service_role'
     OR current_user IN ('postgres', 'supabase_admin')
     OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  NEW.id := OLD.id;
  NEW.user_id := OLD.user_id;
  NEW.slug := OLD.slug;
  NEW.role := OLD.role;
  NEW.status := OLD.status;
  NEW.is_verified := OLD.is_verified;
  NEW.claimed_at := OLD.claimed_at;
  NEW.created_at := OLD.created_at;
  NEW.visits_count := OLD.visits_count;
  NEW.followers_count := OLD.followers_count;
  NEW.likes_count := OLD.likes_count;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_protect_cols ON public.profiles;
CREATE TRIGGER trg_profiles_protect_cols
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_columns();

DROP TRIGGER IF EXISTS trg_socials_updated_at ON public.socials;
CREATE TRIGGER trg_socials_updated_at
  BEFORE UPDATE ON public.socials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_moments_updated_at ON public.moments;
CREATE TRIGGER trg_moments_updated_at
  BEFORE UPDATE ON public.moments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_notebook_updated_at ON public.notebook_pages;
CREATE TRIGGER trg_notebook_updated_at
  BEFORE UPDATE ON public.notebook_pages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_games_updated_at ON public.game_accounts;
CREATE TRIGGER trg_games_updated_at
  BEFORE UPDATE ON public.game_accounts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_audio_updated_at ON public.audio_preferences;
CREATE TRIGGER trg_audio_updated_at
  BEFORE UPDATE ON public.audio_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Atomic visit counter RPC (safe for anon & authenticated; active cards only)
CREATE OR REPLACE FUNCTION public.increment_card_visit(card_slug text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  IF card_slug IS NULL OR length(trim(card_slug)) = 0 THEN
    RETURN NULL;
  END IF;

  UPDATE public.profiles
  SET visits_count = visits_count + 1
  WHERE slug = lower(trim(card_slug))
    AND status = 'active'
  RETURNING visits_count INTO v_count;

  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_card_visit(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_card_visit(text) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Row-Level Security (RLS)
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.card_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.socials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notebook_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audio_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- profiles (NO email/password/hash columns stored here)
DROP POLICY IF EXISTS profiles_select_public_or_owner ON public.profiles;
CREATE POLICY profiles_select_public_or_owner
  ON public.profiles FOR SELECT
  USING (
    status IN ('active', 'unclaimed', 'suspended')
    OR user_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS profiles_insert_admin_only ON public.profiles;
CREATE POLICY profiles_insert_admin_only
  ON public.profiles FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS profiles_update_owner_or_admin ON public.profiles;
CREATE POLICY profiles_update_owner_or_admin
  ON public.profiles FOR UPDATE
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS profiles_delete_admin_only ON public.profiles;
CREATE POLICY profiles_delete_admin_only
  ON public.profiles FOR DELETE
  USING (public.is_admin());

-- card_claims: Intentionally ZERO client policies (Edge Functions service_role only)

-- socials
DROP POLICY IF EXISTS socials_select_active_or_owner ON public.socials;
CREATE POLICY socials_select_active_or_owner
  ON public.socials FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.status = 'active')
    OR public.owns_profile(profile_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS socials_insert_owner_or_admin ON public.socials;
CREATE POLICY socials_insert_owner_or_admin
  ON public.socials FOR INSERT
  WITH CHECK (public.owns_profile(profile_id) OR public.is_admin());

DROP POLICY IF EXISTS socials_update_owner_or_admin ON public.socials;
CREATE POLICY socials_update_owner_or_admin
  ON public.socials FOR UPDATE
  USING (public.owns_profile(profile_id) OR public.is_admin())
  WITH CHECK (public.owns_profile(profile_id) OR public.is_admin());

DROP POLICY IF EXISTS socials_delete_owner_or_admin ON public.socials;
CREATE POLICY socials_delete_owner_or_admin
  ON public.socials FOR DELETE
  USING (public.owns_profile(profile_id) OR public.is_admin());

-- moments
DROP POLICY IF EXISTS moments_select_active_or_owner ON public.moments;
CREATE POLICY moments_select_active_or_owner
  ON public.moments FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.status = 'active')
    OR public.owns_profile(profile_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS moments_insert_owner_or_admin ON public.moments;
CREATE POLICY moments_insert_owner_or_admin
  ON public.moments FOR INSERT
  WITH CHECK (public.owns_profile(profile_id) OR public.is_admin());

DROP POLICY IF EXISTS moments_update_owner_or_admin ON public.moments;
CREATE POLICY moments_update_owner_or_admin
  ON public.moments FOR UPDATE
  USING (public.owns_profile(profile_id) OR public.is_admin())
  WITH CHECK (public.owns_profile(profile_id) OR public.is_admin());

DROP POLICY IF EXISTS moments_delete_owner_or_admin ON public.moments;
CREATE POLICY moments_delete_owner_or_admin
  ON public.moments FOR DELETE
  USING (public.owns_profile(profile_id) OR public.is_admin());

-- notebook_pages
DROP POLICY IF EXISTS notebook_select_active_or_owner ON public.notebook_pages;
CREATE POLICY notebook_select_active_or_owner
  ON public.notebook_pages FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.status = 'active')
    OR public.owns_profile(profile_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS notebook_insert_owner_or_admin ON public.notebook_pages;
CREATE POLICY notebook_insert_owner_or_admin
  ON public.notebook_pages FOR INSERT
  WITH CHECK (public.owns_profile(profile_id) OR public.is_admin());

DROP POLICY IF EXISTS notebook_update_owner_or_admin ON public.notebook_pages;
CREATE POLICY notebook_update_owner_or_admin
  ON public.notebook_pages FOR UPDATE
  USING (public.owns_profile(profile_id) OR public.is_admin())
  WITH CHECK (public.owns_profile(profile_id) OR public.is_admin());

DROP POLICY IF EXISTS notebook_delete_owner_or_admin ON public.notebook_pages;
CREATE POLICY notebook_delete_owner_or_admin
  ON public.notebook_pages FOR DELETE
  USING (public.owns_profile(profile_id) OR public.is_admin());

-- game_accounts
DROP POLICY IF EXISTS games_select_active_or_owner ON public.game_accounts;
CREATE POLICY games_select_active_or_owner
  ON public.game_accounts FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.status = 'active')
    OR public.owns_profile(profile_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS games_insert_owner_or_admin ON public.game_accounts;
CREATE POLICY games_insert_owner_or_admin
  ON public.game_accounts FOR INSERT
  WITH CHECK (public.owns_profile(profile_id) OR public.is_admin());

DROP POLICY IF EXISTS games_update_owner_or_admin ON public.game_accounts;
CREATE POLICY games_update_owner_or_admin
  ON public.game_accounts FOR UPDATE
  USING (public.owns_profile(profile_id) OR public.is_admin())
  WITH CHECK (public.owns_profile(profile_id) OR public.is_admin());

DROP POLICY IF EXISTS games_delete_owner_or_admin ON public.game_accounts;
CREATE POLICY games_delete_owner_or_admin
  ON public.game_accounts FOR DELETE
  USING (public.owns_profile(profile_id) OR public.is_admin());

-- audio_preferences
DROP POLICY IF EXISTS audio_select_active_or_owner ON public.audio_preferences;
CREATE POLICY audio_select_active_or_owner
  ON public.audio_preferences FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.status = 'active')
    OR public.owns_profile(profile_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS audio_insert_owner_or_admin ON public.audio_preferences;
CREATE POLICY audio_insert_owner_or_admin
  ON public.audio_preferences FOR INSERT
  WITH CHECK (public.owns_profile(profile_id) OR public.is_admin());

DROP POLICY IF EXISTS audio_update_owner_or_admin ON public.audio_preferences;
CREATE POLICY audio_update_owner_or_admin
  ON public.audio_preferences FOR UPDATE
  USING (public.owns_profile(profile_id) OR public.is_admin())
  WITH CHECK (public.owns_profile(profile_id) OR public.is_admin());

DROP POLICY IF EXISTS audio_delete_owner_or_admin ON public.audio_preferences;
CREATE POLICY audio_delete_owner_or_admin
  ON public.audio_preferences FOR DELETE
  USING (public.owns_profile(profile_id) OR public.is_admin());

-- admin_audit_logs
DROP POLICY IF EXISTS audit_select_admin_only ON public.admin_audit_logs;
CREATE POLICY audit_select_admin_only
  ON public.admin_audit_logs FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS audit_insert_admin_only ON public.admin_audit_logs;
CREATE POLICY audit_insert_admin_only
  ON public.admin_audit_logs FOR INSERT
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. Storage Bucket (mn-media) & Storage RLS
-- Path convention: {profile_id}/{section}/{filename}.jpg
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'mn-media',
  'mn-media',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
  SET public = true,
      file_size_limit = 5242880,
      allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS mn_media_public_read ON storage.objects;
CREATE POLICY mn_media_public_read
  ON storage.objects FOR SELECT
  USING (bucket_id = 'mn-media');

DROP POLICY IF EXISTS mn_media_owner_insert ON storage.objects;
CREATE POLICY mn_media_owner_insert
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'mn-media'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id::text = (storage.foldername(name))[1]
          AND p.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS mn_media_owner_update ON storage.objects;
CREATE POLICY mn_media_owner_update
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'mn-media'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id::text = (storage.foldername(name))[1]
          AND p.user_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    bucket_id = 'mn-media'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id::text = (storage.foldername(name))[1]
          AND p.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS mn_media_owner_delete ON storage.objects;
CREATE POLICY mn_media_owner_delete
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'mn-media'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id::text = (storage.foldername(name))[1]
          AND p.user_id = auth.uid()
      )
    )
  );
