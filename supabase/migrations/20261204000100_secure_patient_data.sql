ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS height text,
  ADD COLUMN IF NOT EXISTS weight text,
  ADD COLUMN IF NOT EXISTS blood_type text,
  ADD COLUMN IF NOT EXISTS allergies text,
  ADD COLUMN IF NOT EXISTS contact_person text,
  ADD COLUMN IF NOT EXISTS emergency_contact text,
  ADD COLUMN IF NOT EXISTS current_condition_notes text;

CREATE OR REPLACE FUNCTION public.is_clinic_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_profiles
    WHERE user_id = auth.uid()
      AND lower(role::text) IN ('admin', 'staff', 'health_worker', 'nurse')
  );
$$;

REVOKE ALL ON FUNCTION public.is_clinic_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_clinic_staff() TO authenticated;

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.patients, public.appointments, public.patient_history, public.staff_profiles FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.patients, public.appointments, public.patient_history TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.services, public.service_schedule_overrides FROM anon, PUBLIC;
GRANT SELECT ON public.services, public.service_schedule_overrides TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.services, public.service_schedule_overrides TO authenticated;
GRANT SELECT ON public.staff_profiles TO authenticated;

DROP POLICY IF EXISTS "Clinic staff access patients" ON public.patients;
CREATE POLICY "Clinic staff access patients" ON public.patients
  FOR ALL TO authenticated USING (public.is_clinic_staff())
  WITH CHECK (public.is_clinic_staff());

DROP POLICY IF EXISTS "Clinic staff access appointments" ON public.appointments;
CREATE POLICY "Clinic staff access appointments" ON public.appointments
  FOR ALL TO authenticated USING (public.is_clinic_staff())
  WITH CHECK (public.is_clinic_staff());

DROP POLICY IF EXISTS "Clinic staff access patient history" ON public.patient_history;
CREATE POLICY "Clinic staff access patient history" ON public.patient_history
  FOR ALL TO authenticated USING (public.is_clinic_staff())
  WITH CHECK (public.is_clinic_staff());

DROP POLICY IF EXISTS "Staff can read own profile" ON public.staff_profiles;
CREATE POLICY "Staff can read own profile" ON public.staff_profiles
  FOR SELECT TO authenticated USING (user_id = auth.uid());

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_schedule_overrides ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS service_schedule_overrides_service_date_uidx
  ON public.service_schedule_overrides (service_id, service_date);

DROP POLICY IF EXISTS "Clinic staff manage services" ON public.services;
CREATE POLICY "Clinic staff manage services" ON public.services
  FOR ALL TO authenticated USING (public.is_clinic_staff())
  WITH CHECK (public.is_clinic_staff());

DROP POLICY IF EXISTS "Clinic staff manage service schedules" ON public.service_schedule_overrides;
CREATE POLICY "Clinic staff manage service schedules" ON public.service_schedule_overrides
  FOR ALL TO authenticated USING (public.is_clinic_staff())
  WITH CHECK (public.is_clinic_staff());

DROP POLICY IF EXISTS "Public can read active services" ON public.services;
CREATE POLICY "Public can read active services" ON public.services
  FOR SELECT TO anon, authenticated USING (active = true);

DROP POLICY IF EXISTS "Public can read service schedules" ON public.service_schedule_overrides;
CREATE POLICY "Public can read service schedules" ON public.service_schedule_overrides
  FOR SELECT TO anon, authenticated USING (true);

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
        AND a.appointment_date >= current_date
        AND lower(a.status) NOT IN ('cancelled', 'rejected')
      ORDER BY a.appointment_date ASC
      LIMIT 1
    ),
    'history', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', h.id,
        'date', h.visit_date,
        'service', h.appointment_type,
        'doctor', 'Health center staff'
      ) ORDER BY h.visit_date DESC)
      FROM public.patient_history h
      WHERE h.patient_id = patient_row.id
    ), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$$;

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

CREATE OR REPLACE FUNCTION public.get_service_date_availability(
  p_service_id text,
  p_appointment_date date
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  service_row public.services%ROWTYPE;
  override_row public.service_schedule_overrides%ROWTYPE;
  slot_capacity integer;
  reserved_count integer;
BEGIN
  SELECT * INTO service_row
  FROM public.services
  WHERE id::text = p_service_id
    AND active = true;
  IF NOT FOUND THEN
    RETURN 0;
  END IF;
  IF NOT extract(dow FROM p_appointment_date)::integer = ANY(COALESCE(service_row.allowed_days, ARRAY[]::integer[])) THEN
    RETURN 0;
  END IF;

  SELECT * INTO override_row
  FROM public.service_schedule_overrides
  WHERE service_id = service_row.id
    AND service_date = p_appointment_date;
  IF FOUND AND override_row.is_closed THEN
    RETURN 0;
  END IF;
  IF FOUND THEN
    slot_capacity := COALESCE(override_row.capacity, service_row.default_capacity);
  ELSE
    slot_capacity := service_row.default_capacity;
  END IF;

  SELECT count(*) INTO reserved_count
  FROM public.appointments
  WHERE service_id = service_row.id
    AND appointment_date = p_appointment_date
    AND lower(status) NOT IN ('cancelled', 'rejected');

  RETURN GREATEST(COALESCE(slot_capacity, 0) - reserved_count, 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_patient_record(p_patient_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_clinic_staff() THEN
    RAISE EXCEPTION 'Clinic staff authorization is required.';
  END IF;

  DELETE FROM public.patient_history WHERE patient_id = p_patient_id;
  DELETE FROM public.appointments WHERE patient_id = p_patient_id;
  DELETE FROM public.patients WHERE id = p_patient_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_clinic_appointment_status(
  p_appointment_id text,
  p_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  appointment_row public.appointments%ROWTYPE;
  service_row public.services%ROWTYPE;
  override_row public.service_schedule_overrides%ROWTYPE;
  slot_capacity integer;
  reserved_count integer;
BEGIN
  IF NOT public.is_clinic_staff() THEN
    RAISE EXCEPTION 'Clinic staff authorization is required.';
  END IF;
  IF p_status NOT IN ('Approved', 'Rescheduled') THEN
    RAISE EXCEPTION 'Unsupported appointment status.';
  END IF;

  SELECT * INTO appointment_row
  FROM public.appointments
  WHERE id::text = p_appointment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Appointment not found.';
  END IF;

  IF p_status = 'Approved' THEN
    SELECT * INTO service_row
    FROM public.services
    WHERE id = appointment_row.service_id
      AND active = true;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'The appointment service is unavailable.';
    END IF;

    PERFORM pg_advisory_xact_lock(
      hashtext(service_row.id::text || appointment_row.appointment_date::text)
    );

    SELECT * INTO override_row
    FROM public.service_schedule_overrides
    WHERE service_id = service_row.id
      AND service_date = appointment_row.appointment_date;
    IF FOUND AND override_row.is_closed THEN
      RAISE EXCEPTION 'The service is closed on the appointment date.';
    END IF;
    IF NOT extract(dow FROM appointment_row.appointment_date)::integer = ANY(COALESCE(service_row.allowed_days, ARRAY[]::integer[])) THEN
      RAISE EXCEPTION 'The service is not scheduled on the appointment date.';
    END IF;

    IF FOUND THEN
      slot_capacity := COALESCE(override_row.capacity, service_row.default_capacity);
    ELSE
      slot_capacity := service_row.default_capacity;
    END IF;
    SELECT count(*) INTO reserved_count
    FROM public.appointments
    WHERE service_id = service_row.id
      AND appointment_date = appointment_row.appointment_date
      AND id::text <> p_appointment_id
      AND lower(status) NOT IN ('cancelled', 'rejected');

    IF reserved_count >= COALESCE(slot_capacity, 0) THEN
      RAISE EXCEPTION 'No appointment capacity remains for this service and date.';
    END IF;
  END IF;

  UPDATE public.appointments
  SET status = p_status
  WHERE id::text = p_appointment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.lookup_patient_status(text, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_patient_appointment(text, date, text, date, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_service_date_availability(text, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_patient_record(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_clinic_appointment_status(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lookup_patient_status(text, date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_patient_appointment(text, date, text, date, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_service_date_availability(text, date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_patient_record(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_clinic_appointment_status(text, text) TO authenticated;
