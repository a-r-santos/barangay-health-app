CREATE OR REPLACE FUNCTION public.create_patient_appointment(
  p_patient_id text,
  p_date_of_birth date,
  p_service_id text,
  p_appointment_date date,
  p_appointment_time text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  patient_row public.patients%ROWTYPE;
  service_row public.services%ROWTYPE;
  override_row public.service_schedule_overrides%ROWTYPE;
  slot_capacity integer;
  booked_count integer;
  appointment_id text;
BEGIN
  SELECT * INTO patient_row
  FROM public.patients
  WHERE id = upper(trim(p_patient_id))
    AND dob::date = p_date_of_birth;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Patient ID or date of birth did not match a record.';
  END IF;

  SELECT * INTO service_row
  FROM public.services
  WHERE id::text = p_service_id
    AND active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The selected service is unavailable.';
  END IF;

  SELECT * INTO override_row
  FROM public.service_schedule_overrides
  WHERE service_id = service_row.id
    AND service_date = p_appointment_date;

  IF FOUND AND override_row.is_closed THEN
    RAISE EXCEPTION 'The selected service is closed on that date.';
  END IF;

  IF NOT extract(dow FROM p_appointment_date)::integer = ANY(COALESCE(service_row.allowed_days, ARRAY[]::integer[])) THEN
    RAISE EXCEPTION 'The selected service is not scheduled on that date.';
  END IF;

  IF service_row.time_slots IS NULL OR NOT p_appointment_time = ANY(service_row.time_slots) THEN
    RAISE EXCEPTION 'The selected appointment time is unavailable.';
  END IF;

  IF p_appointment_time::time < COALESCE(override_row.start_time, service_row.start_time)
     OR p_appointment_time::time >= COALESCE(override_row.end_time, service_row.end_time) THEN
    RAISE EXCEPTION 'The selected appointment time is outside operating hours.';
  END IF;

  IF FOUND THEN
    slot_capacity := COALESCE(override_row.capacity, service_row.default_capacity);
  ELSE
    slot_capacity := service_row.default_capacity;
  END IF;
  slot_capacity := COALESCE(slot_capacity, 0);

  PERFORM pg_advisory_xact_lock(hashtext(service_row.id::text || p_appointment_date::text));
  SELECT count(*) INTO booked_count
  FROM public.appointments
  WHERE service_id = service_row.id
    AND appointment_date = p_appointment_date
    AND lower(status) NOT IN ('cancelled', 'rejected');

  IF booked_count >= slot_capacity THEN
    RAISE EXCEPTION 'No appointment capacity remains for the selected date.';
  END IF;

  appointment_id := 'APT-' || replace(gen_random_uuid()::text, '-', '');
  INSERT INTO public.appointments (
    id, patient_id, service_id, appointment_date, appointment_time, status
  )
  VALUES (
    appointment_id, patient_row.id, service_row.id, p_appointment_date, p_appointment_time::time, 'Pending'
  );

  RETURN jsonb_build_object(
    'id', appointment_id,
    'patientId', patient_row.id,
    'service', service_row.title,
    'date', p_appointment_date,
    'time', p_appointment_time,
    'status', 'Pending'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_patient_appointment(text, date, text, date, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_patient_appointment(text, date, text, date, text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
