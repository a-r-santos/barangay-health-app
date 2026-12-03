CREATE OR REPLACE FUNCTION public.lookup_patient_portal_records(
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
    'appointments', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', a.id,
        'date', a.appointment_date,
        'time', a.appointment_time,
        'service', COALESCE(s.title, 'Clinic service'),
        'status', a.status
      ) ORDER BY a.appointment_date DESC, a.appointment_time DESC)
      FROM public.appointments a
      LEFT JOIN public.services s ON s.id = a.service_id
      WHERE a.patient_id = patient_row.id
    ), '[]'::jsonb),
    'history', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', h.id,
        'date', h.visit_date,
        'service', h.appointment_type,
        'findings', h.findings,
        'remarks', h.remarks
      ) ORDER BY h.visit_date DESC)
      FROM public.patient_history h
      WHERE h.patient_id = patient_row.id
    ), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.lookup_patient_portal_records(text, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_patient_portal_records(text, date) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
