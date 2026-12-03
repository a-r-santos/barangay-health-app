import { supabase } from './supabase.js';

const PATIENT_COLUMNS = [
  'id', 'status', 'name', 'age', 'dob', 'gender', 'civil_status', 'contact',
  'email', 'address', 'occupation', 'phil_health_no', 'height', 'weight',
  'blood_type', 'allergies', 'contact_person', 'emergency_contact',
  'current_condition', 'current_condition_notes',
].join(',');

function mapHistory(record) {
  return {
    id: record.id,
    date: record.visit_date,
    appointmentType: record.appointment_type,
    findings: record.findings,
    remarks: record.remarks || '',
  };
}

function mapCurrentCondition(condition, notes) {
  if (condition && typeof condition === 'object' && !Array.isArray(condition)) {
    return {
      condition: typeof condition.condition === 'string' ? condition.condition : '',
      notes: typeof condition.notes === 'string' ? condition.notes : notes || '',
    };
  }

  return {
    condition: typeof condition === 'string' ? condition : '',
    notes: notes || '',
  };
}

function mapAppointment(appointment, servicesById, patientName) {
  const service = servicesById.get(appointment.service_id);
  return {
    id: appointment.id,
    patientId: appointment.patient_id,
    serviceId: appointment.service_id,
    name: patientName,
    service: service?.title || 'Clinic service',
    clinic: service?.title || 'Clinic service',
    date: appointment.appointment_date,
    time: appointment.appointment_time,
    status: appointment.status,
  };
}

export async function fetchClinicAppointments() {
  const [appointmentsResult, servicesResult, patientsResult] = await Promise.all([
    supabase
      .from('appointments')
      .select('id,patient_id,service_id,appointment_date,appointment_time,status')
      .order('appointment_date', { ascending: false })
      .order('appointment_time', { ascending: false }),
    supabase.from('services').select('id,title'),
    supabase.from('patients').select('id,name'),
  ]);
  for (const result of [appointmentsResult, servicesResult, patientsResult]) {
    if (result.error) throw result.error;
  }

  const servicesById = new Map(servicesResult.data.map(service => [service.id, service]));
  const patientsById = new Map(patientsResult.data.map(patient => [patient.id, patient]));
  return appointmentsResult.data.map(appointment => (
    mapAppointment(appointment, servicesById, patientsById.get(appointment.patient_id)?.name || '')
  ));
}

export async function fetchStaffIdentity() {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error('No authenticated staff session is available.');

  const { data, error } = await supabase
    .from('staff_profiles')
    .select('role')
    .eq('user_id', user.id)
    .single();
  if (error) throw error;

  return {
    name: 'Staff Account',
    role: data.role,
  };
}

export async function fetchClinicRecords() {
  const [patientsResult, appointmentsResult, historyResult, servicesResult] = await Promise.all([
    supabase.from('patients').select(PATIENT_COLUMNS).order('name'),
    supabase
      .from('appointments')
      .select('id,patient_id,service_id,appointment_date,appointment_time,status')
      .order('appointment_date', { ascending: false })
      .order('appointment_time', { ascending: false }),
    supabase.from('patient_history').select('id,patient_id,visit_date,appointment_type,findings,remarks').order('visit_date', { ascending: false }),
    supabase.from('services').select('id,title'),
  ]);

  for (const result of [patientsResult, appointmentsResult, historyResult, servicesResult]) {
    if (result.error) throw result.error;
  }

  const servicesById = new Map(servicesResult.data.map(service => [service.id, service]));
  const historiesByPatient = new Map();
  for (const record of historyResult.data) {
    const records = historiesByPatient.get(record.patient_id) || [];
    records.push(mapHistory(record));
    historiesByPatient.set(record.patient_id, records);
  }

  const appointmentsByPatient = new Map();
  const patientsById = new Map(patientsResult.data.map(patient => [patient.id, patient]));
  for (const appointment of appointmentsResult.data) {
    const patient = patientsById.get(appointment.patient_id);
    const records = appointmentsByPatient.get(appointment.patient_id) || [];
    records.push(mapAppointment(appointment, servicesById, patient?.name || ''));
    appointmentsByPatient.set(appointment.patient_id, records);
  }

  const patients = patientsResult.data.map(patient => {
    const history = historiesByPatient.get(patient.id) || [];
    const appointments = appointmentsByPatient.get(patient.id) || [];
    const lastVisit = history[0];
    const currentCondition = mapCurrentCondition(
      patient.current_condition,
      patient.current_condition_notes,
    );
    return {
      id: patient.id,
      status: patient.status,
      name: patient.name,
      age: patient.age,
      dob: patient.dob || '',
      gender: patient.gender,
      civilStatus: patient.civil_status || '',
      contact: patient.contact || '',
      email: patient.email || '',
      address: patient.address || '',
      occupation: patient.occupation || '',
      philHealthNo: patient.phil_health_no || '',
      avatar: null,
      overview: {
        lastVisited: lastVisit?.date || 'N/A',
        clinic: lastVisit?.appointmentType || 'N/A',
        dateLastVisited: lastVisit?.date || 'N/A',
        illnessCondition: lastVisit?.findings || 'N/A',
      },
      demographics: {
        height: patient.height || '',
        weight: patient.weight || '',
        bloodType: patient.blood_type || '',
        allergies: patient.allergies || '',
        contactPerson: patient.contact_person || '',
        emergencyContact: patient.emergency_contact || '',
      },
      currentCondition,
      appointments,
      history,
    };
  });

  return {
    patients,
    appointments: appointmentsResult.data.map(appointment => {
      const patient = patientsById.get(appointment.patient_id);
      return mapAppointment(appointment, servicesById, patient?.name || '');
    }),
  };
}

export async function updatePatientRecord(patient) {
  const { error } = await supabase
    .from('patients')
    .update({
      status: patient.status,
      name: patient.name,
      age: patient.age,
      dob: patient.dob || null,
      gender: patient.gender,
      civil_status: patient.civilStatus || null,
      contact: patient.contact || null,
      email: patient.email || null,
      address: patient.address || null,
      occupation: patient.occupation || null,
      phil_health_no: patient.philHealthNo || null,
      height: patient.demographics?.height || null,
      weight: patient.demographics?.weight || null,
      blood_type: patient.demographics?.bloodType || null,
      allergies: patient.demographics?.allergies || null,
      contact_person: patient.demographics?.contactPerson || null,
      emergency_contact: patient.demographics?.emergencyContact || null,
      current_condition: patient.currentCondition?.condition || null,
      current_condition_notes: patient.currentCondition?.notes || null,
    })
    .eq('id', patient.id);
  if (error) throw error;
}

export async function createPatientRecord(patient) {
  const { error } = await supabase.from('patients').insert({
    id: patient.id,
    status: 'Active',
    name: patient.name,
    age: patient.age,
    dob: patient.dob,
    gender: patient.gender,
    contact: patient.contact || null,
    current_condition: null,
    current_condition_notes: null,
  });
  if (error) throw error;
}

export async function deletePatientRecord(patientId) {
  const { error } = await supabase.rpc('delete_patient_record', { p_patient_id: patientId });
  if (error) throw error;
}

export async function addPatientHistory(patientId, record) {
  const { error } = await supabase.from('patient_history').insert({
    id: `REC-${globalThis.crypto?.randomUUID?.() || Date.now()}`,
    patient_id: patientId,
    visit_date: record.date,
    appointment_type: record.appointmentType,
    findings: record.findings,
    remarks: record.remarks,
  });
  if (error) throw error;
}

export async function deletePatientHistory(recordId) {
  const { error } = await supabase.from('patient_history').delete().eq('id', recordId);
  if (error) throw error;
}

export async function updateAppointmentStatus(appointmentId, status) {
  const { error } = await supabase.rpc('update_clinic_appointment_status', {
    p_appointment_id: appointmentId,
    p_status: status,
  });
  if (error) throw error;
}
