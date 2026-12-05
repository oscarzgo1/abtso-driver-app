-- ============================================================
-- Migration 109: driver registration details
-- ============================================================
-- The columns of the company's "Driver registration form". Kept apart from
-- public.drivers because it holds National Insurance, passport and bank
-- details: only a company's payroll admins can read or write it. Drivers and
-- other office roles cannot. Rows go with the driver (ON DELETE CASCADE).
-- Applied to the live project on 2026-12-05.
-- ============================================================

CREATE TABLE public.driver_details (
  driver_id                 uuid PRIMARY KEY REFERENCES public.drivers(id) ON DELETE CASCADE,
  organization_id           uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  registered_at             timestamptz,
  address_line              text,
  post_code                 text,
  national_insurance_number text,
  driving_licence_number    text,
  passport_number           text,
  share_code                text,
  ce_licence_date           date,
  licence_valid_from        date,
  licence_expiry_date       date,
  cpc_valid_from            date,
  cpc_expiry_date           date,
  driver_card_expiry_date   date,
  licence_points            integer CHECK (licence_points BETWEEN 0 AND 99),
  employment_type           text,
  company_or_utr            text,
  vat_registered            text,
  bank_account_name         text,
  bank_sort_code            text,
  bank_account_number       text,
  emergency_contact         text,
  documents_note            text,
  import_notes              text,
  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX driver_details_org_idx ON public.driver_details (organization_id);

ALTER TABLE public.driver_details ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.driver_details FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.driver_details TO authenticated;

CREATE POLICY driver_details_payroll_admin ON public.driver_details
  FOR ALL TO authenticated
  USING (public.is_org_payroll_admin() AND organization_id = public.current_org_id())
  WITH CHECK (
    public.is_org_payroll_admin()
    AND organization_id = public.current_org_id()
    AND EXISTS (SELECT 1 FROM public.drivers d
                WHERE d.id = driver_details.driver_id
                  AND d.organization_id = driver_details.organization_id)
  );

CREATE OR REPLACE FUNCTION public.touch_driver_details()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $fn$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$fn$;
CREATE TRIGGER driver_details_touch BEFORE UPDATE ON public.driver_details
  FOR EACH ROW EXECUTE FUNCTION public.touch_driver_details();
