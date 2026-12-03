import { supabase } from './supabase';

export async function fetchServiceReservationCounts(serviceDates) {
  if (serviceDates.length === 0) return {};

  const serviceIds = [...new Set(serviceDates.map(({ serviceId }) => serviceId))];
  const dates = [...new Set(serviceDates.map(({ date }) => date))];
  const { data, error } = await supabase
    .from('appointments')
    .select('service_id,appointment_date,status')
    .in('service_id', serviceIds)
    .in('appointment_date', dates);
  if (error) throw error;

  const requestedDates = new Set(serviceDates.map(({ serviceId, date }) => `${serviceId}:${date}`));
  return data.reduce((counts, appointment) => {
    if (['cancelled', 'rejected'].includes(appointment.status?.trim().toLowerCase())) {
      return counts;
    }

    const key = `${appointment.service_id}:${appointment.appointment_date}`;
    if (requestedDates.has(key)) counts[key] = (counts[key] || 0) + 1;
    return counts;
  }, {});
}

export async function fetchServicesWithSchedules() {
  const [{ data: services, error: servicesError }, { data: overrides, error: overridesError }] = await Promise.all([
    supabase
      .from('services')
      .select('id, title, shift, allowed_days, start_time, end_time, default_capacity, active')
      .eq('active', true)
      .order('title'),
    supabase
      .from('service_schedule_overrides')
      .select('service_id, service_date, is_closed, start_time, end_time, capacity'),
  ]);

  if (servicesError) throw servicesError;
  if (overridesError) throw overridesError;

  const overridesByService = new Map();
  for (const override of overrides) {
    const serviceOverrides = overridesByService.get(override.service_id) || [];
    serviceOverrides.push(override);
    overridesByService.set(override.service_id, serviceOverrides);
  }

  return services.map(service => {
    const serviceOverrides = overridesByService.get(service.id) || [];
    const dateSlots = {};
    const dateHours = {};
    const dateClosures = {};

    for (const override of serviceOverrides) {
      if (override.capacity !== null) dateSlots[override.service_date] = override.capacity;
      if (override.is_closed) dateClosures[override.service_date] = true;
      if (override.start_time || override.end_time) {
        dateHours[override.service_date] = {
          startTime: (override.start_time || service.start_time || '').slice(0, 5),
          endTime: (override.end_time || service.end_time || '').slice(0, 5),
        };
      }
    }

    return {
      id: service.id,
      title: service.title,
      shift: service.shift,
      allowedDays: service.allowed_days || [],
      startTime: (service.start_time || '').slice(0, 5),
      endTime: (service.end_time || '').slice(0, 5),
      defaultCapacity: service.default_capacity,
      active: service.active,
      dateSlots,
      dateHours,
      dateClosures,
    };
  });
}

export async function updateServiceAllowedDays(serviceId, allowedDays) {
  const { error } = await supabase
    .from('services')
    .update({ allowed_days: allowedDays })
    .eq('id', serviceId);
  if (error) throw error;
}

export async function saveServiceScheduleOverride(serviceId, serviceDate, values) {
  const { error } = await supabase
    .from('service_schedule_overrides')
    .upsert(
      { service_id: serviceId, service_date: serviceDate, ...values },
      { onConflict: 'service_id,service_date' }
    );
  if (error) throw error;
}
