import { CLINIC_SERVICE_PRESENTATION } from '../constants/clinicServices';
import { supabase } from './supabase';

const PRESENTATION_ID_BY_SERVICE_ID = {
  general: 'general-consult',
};

export async function fetchClinicServices() {
  const [{ data, error }, { data: overrides, error: overridesError }] = await Promise.all([
    supabase
      .from('services')
      .select('id, title, shift, description, attended_by, allowed_days, start_time, end_time, time_slots, default_capacity, active')
      .eq('active', true)
      .order('title'),
    supabase
      .from('service_schedule_overrides')
      .select('service_id, service_date, is_closed, start_time, end_time, capacity'),
  ]);

  if (error) throw error;
  if (overridesError) throw overridesError;

  const overridesByService = new Map();
  for (const override of overrides) {
    const serviceOverrides = overridesByService.get(override.service_id) || {};
    serviceOverrides[override.service_date] = override;
    overridesByService.set(override.service_id, serviceOverrides);
  }

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return data.map(service => {
    const presentationId = PRESENTATION_ID_BY_SERVICE_ID[service.id] || service.id;
    const presentation = CLINIC_SERVICE_PRESENTATION[presentationId] || {};

    return {
      ...presentation,
      icon: presentation.icon || 'medical-bag',
      color: presentation.color || '#1e3a8a',
      bgColor: presentation.bgColor || 'bg-blue-50',
      id: service.id,
      name: service.title,
      title: service.title,
      shift: service.shift,
      description: service.description || '',
      schedule: (service.allowed_days || []).map(day => dayNames[day]).filter(Boolean).join(', '),
      availableDays: service.allowed_days || [],
      timeSlots: service.time_slots || [],
      startTime: (service.start_time || '').slice(0, 5),
      endTime: (service.end_time || '').slice(0, 5),
      maxSlotsPerDay: service.default_capacity,
      attendedBy: service.attended_by || service.shift || 'Health center staff',
      dateOverrides: overridesByService.get(service.id) || {},
      bookings: {},
    };
  });
}
