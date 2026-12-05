-- ============================================================
-- Migration 105: a shift counts from 10 minutes
-- ============================================================
-- * A shift that is clocked out within 10 minutes of starting is not kept at
--   all: no history record, no pay line. (Its GPS points and alerts go with it
--   because they belong to the shift.) A short shift that has a fuel receipt or
--   a parking claim attached is kept, so those claims are never lost.
-- * The "micro-shift" pay guard used to zero the pay of anything under 15
--   minutes. A shift of 10 minutes or more is now paid, so the guard is
--   moved to 10 minutes (it only matters for the kept short shifts above).
-- ============================================================

BEGIN;

SET LOCAL lock_timeout = '5s';

-- 1. Pay guard: 15 minutes -> 10 minutes. Done on the live definition, so
--    nothing else in the function is touched.
DO $$
DECLARE d TEXT;
BEGIN
  d := pg_get_functiondef('public.calculate_shift_financials'::regproc);
  IF position('IF NEW.total_hours < 0.25 AND NOT COALESCE' IN d) = 0 THEN
    RAISE NOTICE 'calculate_shift_financials has no 15-minute guard: nothing to change';
  ELSE
    EXECUTE replace(d, 'IF NEW.total_hours < 0.25 AND NOT COALESCE', 'IF v_gross_secs < 600 AND NOT COALESCE');
  END IF;
END $$;

-- 2. A shift clocked out in under 10 minutes disappears.
CREATE OR REPLACE FUNCTION public.drop_short_shift()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF OLD.end_time IS NULL
     AND NEW.end_time IS NOT NULL
     AND NEW.end_time - NEW.start_time < interval '10 minutes'
     AND NOT EXISTS (SELECT 1 FROM public.fuel_receipts WHERE shift_id = NEW.id)
     AND NOT EXISTS (SELECT 1 FROM public.parking_expenses WHERE shift_id = NEW.id)
  THEN
    DELETE FROM public.shifts WHERE id = NEW.id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_drop_short_shift ON public.shifts;
CREATE TRIGGER trg_drop_short_shift
  AFTER UPDATE OF end_time ON public.shifts
  FOR EACH ROW EXECUTE FUNCTION public.drop_short_shift();

NOTIFY pgrst, 'reload schema';

COMMIT;
