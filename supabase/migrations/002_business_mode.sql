-- ============================================================================
-- M&N Card — Business Profile Mode (v2.41 + v2.41.1 Services & Price List)
-- Migration: 002_business_mode.sql
--
-- Idempotent PostgreSQL upgrade adding Business Profile Mode support to
-- public.profiles without creating extra tables:
--   - profile_type: 'personal' | 'business' (defaults to 'personal')
--   - business_meta: jsonb storing Business Info, Services & Price List, and
--     Payment & QR metadata.
--
-- Expected business_meta JSONB shape:
-- {
--   "businessName": "M&N Coffee Bar",
--   "tagline": "Specialty espresso, mobile carts & fresh roasts.",
--   "category": "Cafe & Catering",
--   "location": "Quezon City, Metro Manila",
--   "hours": "Daily · 8:00 AM – 8:00 PM",
--   "phone": "+63 917 555 0148",
--   "email": "hello@mncoffeebar.ph",
--   "bookingUrl": "https://m.me/61596858306428",
--   "website": "",
--   "servicesTitle": "Services & Price List",
--   "services": [
--     {
--       "id": "svc-1",
--       "name": "Coffee Cart Catering",
--       "price": "₱6,500+",
--       "description": "Mobile espresso bar for weddings, birthdays & corporate events",
--       "category": "Events",
--       "badge": "Popular"
--     }
--   ],
--   "payments": [
--     {
--       "id": "pay-1",
--       "method": "GCash",
--       "accountName": "M&N Coffee Bar",
--       "accountNumber": "0917 555 0148",
--       "notes": "Send screenshot after transfer"
--     }
--   ],
--   "qrImageUrl": ""
-- }
--
-- Promote an existing card slug to Business Mode (run in SQL Editor):
--   UPDATE public.profiles
--   SET profile_type = 'business'
--   WHERE slug = '<your-card-slug>';
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS profile_type text NOT NULL DEFAULT 'personal';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'profiles_profile_type_check'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_profile_type_check
      CHECK (profile_type IN ('personal', 'business'));
  END IF;
END
$$;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS business_meta jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_profiles_profile_type
  ON public.profiles (profile_type);

-- Ensure profile_type stays protected from non-admin self-updates (matches 001),
-- while allowing owners to update business_meta freely via existing UPDATE RLS policy.
CREATE OR REPLACE FUNCTION public.protect_profile_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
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
  NEW.profile_type := OLD.profile_type;
  NEW.claimed_at := OLD.claimed_at;
  NEW.created_at := OLD.created_at;
  NEW.visits_count := OLD.visits_count;
  NEW.followers_count := OLD.followers_count;
  NEW.likes_count := OLD.likes_count;

  RETURN NEW;
END;
$$;
