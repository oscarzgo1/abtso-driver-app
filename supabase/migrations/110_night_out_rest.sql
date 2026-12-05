-- ============================================================
-- Migration 110: Night Out rest
-- ============================================================
-- Starting a night out ends the working day at that moment (paid time stops),
-- records the rest the driver is taking and leaves the night out waiting for
-- the office to approve. The next clock-in is a new shift, so it is priced as
-- a new day by the company's pay rules.
-- Applied to the live project on 2026-12-05.
-- ============================================================

ALTER TABLE public.shifts
  ADD COLUMN IF NOT EXISTS rest_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS rest_hours numeric(5,2),
  ADD COLUMN IF NOT EXISTS rest_until timestamptz;

CREATE OR REPLACE FUNCTION public.start_night_out(
  p_shift_id uuid,
  p_rest_hours numeric,
  p_tapped_at timestamptz DEFAULT now(),
  p_latitude double precision DEFAULT NULL,
  p_longitude double precision DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
  v_shift public.shifts%ROWTYPE;
  v_at timestamptz;
BEGIN
  SELECT * INTO v_shift FROM public.shifts
   WHERE id = p_shift_id AND driver_id = auth.uid()
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Shift not found.' USING ERRCODE = '42501';
  END IF;
  IF v_shift.end_time IS NOT NULL OR v_shift.status <> 'active' THEN
    RAISE EXCEPTION 'This shift has already ended.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.organizations o
                  WHERE o.id = v_shift.organization_id AND o.allow_driver_night_out_requests) THEN
    RAISE EXCEPTION 'Night outs are not switched on for your company.';
  END IF;
  IF p_rest_hours IS NULL OR p_rest_hours < 1 OR p_rest_hours > 72 THEN
    RAISE EXCEPTION 'Choose a rest between 1 and 72 hours.';
  END IF;

  -- The moment the driver pressed the button (the inspection comes after it),
  -- never in the future and never more than two hours back.
  v_at := GREATEST(v_shift.start_time,
                   LEAST(now(), GREATEST(COALESCE(p_tapped_at, now()), now() - interval '2 hours')));
  IF v_at - v_shift.start_time < interval '10 minutes' THEN
    RAISE EXCEPTION 'A night out can start once the shift is at least 10 minutes long.';
  END IF;

  UPDATE public.shifts SET
    end_time = v_at,
    status = 'completed',
    end_lat = COALESCE(p_latitude, end_lat),
    end_lng = COALESCE(p_longitude, end_lng),
    rest_started_at = v_at,
    rest_hours = p_rest_hours,
    rest_until = v_at + make_interval(secs => (p_rest_hours * 3600)::double precision),
    night_out_status = CASE WHEN night_out_status IN ('approved', 'rejected') THEN night_out_status ELSE 'pending' END
  WHERE id = p_shift_id
  RETURNING * INTO v_shift;

  RETURN to_jsonb(v_shift);
END;
$fn$;

REVOKE ALL ON FUNCTION public.start_night_out(uuid, numeric, timestamptz, double precision, double precision) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_night_out(uuid, numeric, timestamptz, double precision, double precision) TO authenticated;
