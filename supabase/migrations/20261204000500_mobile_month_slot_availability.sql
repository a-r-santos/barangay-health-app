CREATE OR REPLACE FUNCTION public.get_service_month_availability(
  p_service_id text,
  p_year integer,
  p_month integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  service_row public.services%ROWTYPE;
  month_start date;
  month_end date;
  result jsonb;
BEGIN
  IF p_month < 1 OR p_month > 12 THEN
    RAISE EXCEPTION 'Month must be between 1 and 12.';
  END IF;

  month_start := make_date(p_year, p_month, 1);
  month_end := (month_start + interval '1 month - 1 day')::date;

  SELECT * INTO service_row
  FROM public.services
  WHERE id::text = p_service_id
    AND active = true;

  IF NOT FOUND THEN
    RETURN '{}'::jsonb;
  END IF;

  SELECT COALESCE(
    jsonb_object_agg(
      to_char(calendar_day.appointment_date, 'YYYY-MM-DD'),
      CASE
        WHEN schedule_override.is_closed
          OR NOT extract(dow FROM calendar_day.appointment_date)::integer = ANY(
            COALESCE(service_row.allowed_days, ARRAY[]::integer[])
          )
        THEN 0
        ELSE GREATEST(
          COALESCE(schedule_override.capacity, service_row.default_capacity, 0) - reservation.reserved_count,
          0
        )
      END
    ),
    '{}'::jsonb
  ) INTO result
  FROM (
    SELECT generated_days.day::date AS appointment_date
    FROM generate_series(month_start, month_end, interval '1 day') AS generated_days(day)
  ) AS calendar_day
  LEFT JOIN public.service_schedule_overrides AS schedule_override
    ON schedule_override.service_id = service_row.id
    AND schedule_override.service_date = calendar_day.appointment_date
  CROSS JOIN LATERAL (
    SELECT count(*)::integer AS reserved_count
    FROM public.appointments AS appointment
    WHERE appointment.service_id = service_row.id
      AND appointment.appointment_date = calendar_day.appointment_date
      AND lower(trim(appointment.status)) NOT IN ('cancelled', 'rejected')
  ) AS reservation;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_service_month_availability(text, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_service_month_availability(text, integer, integer) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
