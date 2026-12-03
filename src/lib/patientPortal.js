import { supabase } from './supabase';

export async function lookupPatientStatus(patientId, dateOfBirth) {
  const { data, error } = await supabase.rpc('lookup_patient_portal_records', {
    p_patient_id: patientId.trim().toUpperCase(),
    p_date_of_birth: dateOfBirth,
  });
  if (error) throw error;
  return data;
}

export async function createPatientAppointment({
  patientId,
  dateOfBirth,
  serviceId,
  appointmentDate,
  appointmentTime,
}) {
  const { data, error } = await supabase.rpc('create_patient_appointment', {
    p_patient_id: patientId.trim().toUpperCase(),
    p_date_of_birth: dateOfBirth,
    p_service_id: serviceId,
    p_appointment_date: appointmentDate,
    p_appointment_time: appointmentTime,
  });
  if (error) throw error;
  return data;
}

export async function getServiceDateAvailability(serviceId, appointmentDate) {
  const { data, error } = await supabase.rpc('get_service_date_availability', {
    p_service_id: serviceId,
    p_appointment_date: appointmentDate,
  });
  if (error) throw error;
  return data;
}

export async function getServiceMonthAvailability(serviceId, year, month) {
  const { data, error } = await supabase.rpc('get_service_month_availability', {
    p_service_id: serviceId,
    p_year: year,
    p_month: month + 1,
  });
  if (error) throw error;
  return data;
}
