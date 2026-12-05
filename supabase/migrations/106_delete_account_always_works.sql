-- ============================================================
-- Migration 106: any account can be deleted, at any time
-- ============================================================
-- platform_delete_account (migration 080) removed a fixed list of tables.
-- It failed with: update or delete on table "depots" violates foreign key
-- constraint "shifts_depot_id_fkey" because some shifts of ANOTHER company
-- pointed at this company's depot (a cross-company reference), and later
-- tables (employee_rota, payroll_records, ...) were never added to the list.
--
-- Now:
--   1. References from other companies into this company's depots and
--      vehicles are cleared first (the other company keeps its shift; it
--      only loses the link to a depot/unit that no longer exists).
--   2. Every table with an organization_id column is emptied for this
--      company, in repeated passes, so the order of foreign keys and any
--      table added in the future cannot block the delete.
--   3. One-off clean-up of existing cross-company links.
--
-- access_requests is kept (organization_id is SET NULL) as before.
-- ============================================================

BEGIN;

SET LOCAL lock_timeout = '5s';

-- One-off: a shift must only point at its own company's depot and units.
UPDATE public.shifts s SET depot_id = NULL
WHERE depot_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.depots d WHERE d.id = s.depot_id AND d.organization_id = s.organization_id);
UPDATE public.shifts s SET vehicle_id = NULL
WHERE vehicle_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.vehicles v WHERE v.id = s.vehicle_id AND v.organization_id = s.organization_id);
UPDATE public.shifts s SET trailer_id = NULL
WHERE trailer_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.vehicles v WHERE v.id = s.trailer_id AND v.organization_id = s.organization_id);

-- The Unit Status Ledger is append-only, which also blocked deleting a
-- company that has ledger rows. A permanent company delete by the platform
-- owner (platform_delete_account sets the flag below for its own
-- transaction only) is the one allowed exception; every other delete or
-- update is still refused.
CREATE OR REPLACE FUNCTION public.unit_status_ledger_immutable()
RETURNS trigger
LANGUAGE plpgsql
AS $fn$
BEGIN
  IF TG_OP = 'DELETE'
     AND current_setting('tachyo.account_deletion', true) = 'on'
     AND public.is_platform_admin() THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'The Unit Status Ledger is permanent: entries cannot be changed or removed.' USING ERRCODE = '42501';
END;
$fn$;

CREATE OR REPLACE FUNCTION public.platform_delete_account(p_organization_id UUID, p_confirm_name TEXT)
RETURNS TABLE (deleted_auth_ids UUID[])
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_name TEXT;
  v_auth_ids UUID[];
  v_tables TEXT[];
  v_t TEXT;
  v_pass INT;
  v_progress BOOLEAN;
  v_rows BIGINT;
BEGIN
  IF NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Only the platform owner can delete an account.' USING ERRCODE = '42501';
  END IF;

  IF p_organization_id = public.current_org_id() THEN
    RAISE EXCEPTION 'Cannot delete your own company from here.';
  END IF;

  SELECT name INTO v_name FROM public.organizations WHERE id = p_organization_id;
  IF v_name IS NULL THEN
    RAISE EXCEPTION 'Account not found.';
  END IF;
  IF p_confirm_name IS NULL OR p_confirm_name <> v_name THEN
    RAISE EXCEPTION 'Company name did not match — nothing was deleted.';
  END IF;

  PERFORM set_config('tachyo.account_deletion', 'on', true);

  -- Auth users to remove afterwards (drivers + office logins).
  SELECT array_agg(id) INTO v_auth_ids FROM (
    SELECT id FROM public.drivers WHERE organization_id = p_organization_id
    UNION
    SELECT id FROM public.user_roles WHERE organization_id = p_organization_id
  ) ids;

  -- Other companies' rows that point into this company: clear the link.
  UPDATE public.shifts SET depot_id = NULL
    WHERE organization_id <> p_organization_id
      AND depot_id IN (SELECT id FROM public.depots WHERE organization_id = p_organization_id);
  UPDATE public.shifts SET vehicle_id = NULL
    WHERE organization_id <> p_organization_id
      AND vehicle_id IN (SELECT id FROM public.vehicles WHERE organization_id = p_organization_id);
  UPDATE public.shifts SET trailer_id = NULL
    WHERE organization_id <> p_organization_id
      AND trailer_id IN (SELECT id FROM public.vehicles WHERE organization_id = p_organization_id);
  UPDATE public.fuel_receipts SET vehicle_id = NULL
    WHERE organization_id <> p_organization_id
      AND vehicle_id IN (SELECT id FROM public.vehicles WHERE organization_id = p_organization_id);
  UPDATE public.fuel_receipts SET trailer_id = NULL
    WHERE organization_id <> p_organization_id
      AND trailer_id IN (SELECT id FROM public.vehicles WHERE organization_id = p_organization_id);
  UPDATE public.incident_reports SET vehicle_id = NULL
    WHERE organization_id <> p_organization_id
      AND vehicle_id IN (SELECT id FROM public.vehicles WHERE organization_id = p_organization_id);
  UPDATE public.incident_reports SET trailer_id = NULL
    WHERE organization_id <> p_organization_id
      AND trailer_id IN (SELECT id FROM public.vehicles WHERE organization_id = p_organization_id);
  UPDATE public.walkaround_checks SET trailer_id = NULL
    WHERE organization_id <> p_organization_id
      AND trailer_id IN (SELECT id FROM public.vehicles WHERE organization_id = p_organization_id);
  -- vehicle_id is NOT NULL here, so a check on a deleted unit can't be kept.
  DELETE FROM public.walkaround_checks
    WHERE organization_id <> p_organization_id
      AND vehicle_id IN (SELECT id FROM public.vehicles WHERE organization_id = p_organization_id);

  -- Every table that belongs to a company, except the access-request
  -- history (kept, organization_id SET NULL).
  SELECT array_agg(c.table_name ORDER BY c.table_name) INTO v_tables
  FROM information_schema.columns c
  JOIN information_schema.tables t
    ON t.table_schema = c.table_schema AND t.table_name = c.table_name AND t.table_type = 'BASE TABLE'
  WHERE c.table_schema = 'public'
    AND c.column_name = 'organization_id'
    AND c.table_name NOT IN ('organizations', 'access_requests');

  -- Repeated passes: a delete blocked by a foreign key is retried after
  -- the tables that depend on it have been emptied.
  FOR v_pass IN 1..12 LOOP
    v_progress := FALSE;
    FOREACH v_t IN ARRAY v_tables LOOP
      BEGIN
        EXECUTE format('DELETE FROM public.%I WHERE organization_id = $1', v_t) USING p_organization_id;
        GET DIAGNOSTICS v_rows = ROW_COUNT;
        IF v_rows > 0 THEN v_progress := TRUE; END IF;
      EXCEPTION WHEN foreign_key_violation THEN
        NULL; -- retry on the next pass
      END;
    END LOOP;
    EXIT WHEN NOT v_progress;
  END LOOP;

  -- Raises a clear error naming the blocker if anything is still linked.
  DELETE FROM public.organizations WHERE id = p_organization_id;

  PERFORM public.record_audit(NULL, 'account_deleted', auth.email(), NULL, NULL, jsonb_build_object('organization_id', p_organization_id, 'name', v_name));

  RETURN QUERY SELECT COALESCE(v_auth_ids, ARRAY[]::UUID[]);
END;
$$;

REVOKE ALL ON FUNCTION public.platform_delete_account(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.platform_delete_account(UUID, TEXT) TO authenticated;

COMMIT;
