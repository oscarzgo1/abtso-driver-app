-- ============================================================
-- Migration 107: drivers sign in with an e-mailed code
-- ============================================================
-- Additive only: company code + Driver ID + PIN keeps working, so older
-- app builds are not locked out.
--
--   drivers.email         the address the sign-in code is sent to.
--                         Unique across ALL companies (case-insensitive):
--                         one e-mail always identifies exactly one person,
--                         so records can never cross between companies.
--   user_roles.phone      office users' phone number.
--   email_login_codes     one-time codes and reset-mail throttling. Only
--                         the Edge Functions (service role) can touch it.
-- ============================================================

BEGIN;

SET LOCAL lock_timeout = '5s';

ALTER TABLE public.drivers ADD COLUMN IF NOT EXISTS email TEXT;

CREATE OR REPLACE FUNCTION public.normalise_driver_email()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.email := NULLIF(lower(btrim(NEW.email)), '');
  IF NEW.email IS NOT NULL AND NEW.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'That e-mail address is not valid.' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_drivers_normalise_email ON public.drivers;
CREATE TRIGGER trg_drivers_normalise_email
  BEFORE INSERT OR UPDATE OF email ON public.drivers
  FOR EACH ROW EXECUTE FUNCTION public.normalise_driver_email();

CREATE UNIQUE INDEX IF NOT EXISTS drivers_email_unique
  ON public.drivers (email) WHERE email IS NOT NULL;

ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS phone TEXT;

CREATE TABLE IF NOT EXISTS public.email_login_codes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purpose     TEXT NOT NULL CHECK (purpose IN ('driver_login', 'admin_reset')),
  email       TEXT NOT NULL,
  driver_id   UUID REFERENCES public.drivers(id) ON DELETE CASCADE,
  code_hash   TEXT,
  attempts    INT NOT NULL DEFAULT 0,
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS email_login_codes_lookup
  ON public.email_login_codes (purpose, email, created_at DESC);

-- RLS on with no policies: no browser or app can read or write codes.
ALTER TABLE public.email_login_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.email_login_codes FROM anon, authenticated;

-- An office user saves their own phone number.
CREATE OR REPLACE FUNCTION public.set_my_phone(p_phone TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_phone TEXT := NULLIF(btrim(p_phone), '');
BEGIN
  IF v_phone IS NOT NULL AND v_phone !~ '^\+?[0-9 ()-]{7,20}$' THEN
    RAISE EXCEPTION 'That phone number is not valid.' USING ERRCODE = '22023';
  END IF;
  UPDATE public.user_roles SET phone = v_phone WHERE lower(email) = lower(auth.email());
END;
$$;
REVOKE ALL ON FUNCTION public.set_my_phone(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_my_phone(TEXT) TO authenticated;

COMMIT;

-- A new office login takes the phone number given at "Request access".
CREATE OR REPLACE FUNCTION public.user_roles_default_phone()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.phone IS NULL THEN
    SELECT NULLIF(btrim(r.phone), '') INTO NEW.phone
    FROM public.access_requests r
    WHERE lower(r.email) = lower(NEW.email)
    ORDER BY r.created_at DESC LIMIT 1;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_user_roles_default_phone ON public.user_roles;
CREATE TRIGGER trg_user_roles_default_phone BEFORE INSERT ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.user_roles_default_phone();
