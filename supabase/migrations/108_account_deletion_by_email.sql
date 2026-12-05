-- ============================================================
-- Migration 108: signed-out account-deletion request by e-mail
-- ============================================================
-- The driver app no longer asks for a company code or Driver ID, so the
-- sign-in screen identifies the account by the employee's e-mail (unique
-- across all companies, migration 107). As before it always answers the
-- same and only files a request; an administrator has to confirm it.
-- request_account_deletion_public (migration 100) stays for older builds.
-- ============================================================

BEGIN;

SET LOCAL lock_timeout = '5s';

CREATE OR REPLACE FUNCTION public.request_account_deletion_by_email(p_email TEXT, p_reason TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE d public.drivers%ROWTYPE;
BEGIN
  IF coalesce(btrim(p_email), '') = '' THEN
    RAISE EXCEPTION 'Enter your e-mail address.';
  END IF;

  SELECT * INTO d FROM public.drivers WHERE email = lower(btrim(p_email));
  -- Same answer whether or not it matched.
  IF NOT FOUND THEN
    RETURN;
  END IF;

  INSERT INTO public.account_deletion_requests (organization_id, driver_id, driver_ref, driver_name, reason, source)
  VALUES (d.organization_id, d.id, d.driver_id, d.full_name, NULLIF(left(btrim(coalesce(p_reason, '')), 500), ''), 'login')
  ON CONFLICT DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.request_account_deletion_by_email(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_account_deletion_by_email(TEXT, TEXT) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
