CREATE OR REPLACE FUNCTION public.lookup_patient_status(
  p_patient_id text,
  p_date_of_birth date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  patient_row public.patients%ROWTYPE;
  result jsonb;
BEGIN
  SELECT * INTO patient_row
  FROM public.patients
  WHERE id = upper(trim(p_patient_id))
    AND dob::date = p_date_of_birth;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Patient ID or date of birth did not match a record.';
  END IF;

  SELECT jsonb_build_object(
    'name', patient_row.name,
    'activeAppointment', (
      SELECT jsonb_build_object(
        'date', a.appointment_date,
        'time', a.appointment_time,
        'service', s.title,
        'status', a.status
      )
      FROM public.appointments a
      JOIN public.services s ON s.id = a.service_id
      WHERE a.patient_id = patient_row.id
        AND lower(trim(a.status)) IN ('pending', 'approved')
      ORDER BY
        CASE WHEN lower(trim(a.status)) = 'pending' THEN 0 ELSE 1 END,
        a.appointment_date ASC,
        a.appointment_time ASC
      LIMIT 1
    ),
    'history', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', a.id,
        'date', a.appointment_date,
        'time', a.appointment_time,
        'service', s.title,
        'doctor', 'Health center staff',
        'status', a.status
      ) ORDER BY a.appointment_date DESC, a.appointment_time DESC)
      FROM public.appointments a
      JOIN public.services s ON s.id = a.service_id
      WHERE a.patient_id = patient_row.id
        AND lower(trim(a.status)) IN ('completed', 'rescheduled')
    ), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.lookup_patient_status(text, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_patient_status(text, date) TO anon, authenticated;
