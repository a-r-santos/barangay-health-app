import React, { useState, useRef, useEffect } from 'react';
import { Edit3, Check, Calendar as CalendarIcon, Clock, Layers, ChevronLeft, ChevronRight, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

const CONSULTATION_SERVICES = [
  { id: 'general', title: 'General Consultation', shift: 'General Consultation', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 25 },
  { id: 'dental-care', title: 'Dental Care', shift: 'Dental Service', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 20 },
  { id: 'child-nutrition', title: 'Child Nutrition', shift: 'Nutrition Service', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 20 },
  { id: 'adult-immunization', title: 'Adult Immunization', shift: 'Immunization Service', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 20 },
  { id: 'postpartum', title: 'Postpartum', shift: 'Maternal Care', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 20 },
  { id: 'child-immunization', title: 'Child Immunization', shift: 'Immunization Service', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 20 },
  { id: 'firecracker-injury', title: 'Firecracker Injury', shift: 'Emergency Care', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 15 },
  { id: 'covid', title: 'Covid', shift: 'Health Screening', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 20 },
  { id: 'prenatal', title: 'Prenatal', shift: 'Maternal Service', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 20 },
  { id: 'child-care', title: 'Child Care', shift: 'Child Health Service', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 20 },
  { id: 'injury', title: 'Injury', shift: 'Emergency Care', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 15 },
  { id: 'family-planning', title: 'Family Planning', shift: 'Reproductive Health', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 20 },
  { id: 'tuberculosis', title: 'Tuberculosis', shift: 'Infection Control', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 15 },
  { id: 'sick-children', title: 'Sick Children', shift: 'Pediatric Care', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 20 },
  { id: 'animal-bite', title: 'Animal Bite', shift: 'Emergency Service', allowedDays: [1, 2, 3, 4, 5], dateSlots: {}, defaultCapacity: 15 }
].map(service => ({ ...service, startTime: '08:00', endTime: '17:00', dateHours: {} }));

const WEEKDAYS = [
  { label: 'Su', index: 0, fullName: 'Sunday' },
  { label: 'M',  index: 1, fullName: 'Monday' },
  { label: 'T',  index: 2, fullName: 'Tuesday' },
  { label: 'W',  index: 3, fullName: 'Wednesday' },
  { label: 'Th', index: 4, fullName: 'Thursday' },
  { label: 'F',  index: 5, fullName: 'Friday' },
  { label: 'Sa', index: 6, fullName: 'Saturday' }
];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const formatDateLocal = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const parseDateLocal = (str) => {
  const [year, month, day] = str.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const parseTimeParts = (value) => {
  const [hourValue, minute] = value.split(':').map(Number);
  const hour = hourValue % 12 || 12;
  return {
    hour: String(hour).padStart(2, '0'),
    minute: String(minute).padStart(2, '0'),
    period: hourValue >= 12 ? 'PM' : 'AM'
  };
};

const formatTimeValue = ({ hour, minute, period }) => {
  const hourValue = Number(hour) % 12 + (period === 'PM' ? 12 : 0);
  return `${String(hourValue).padStart(2, '0')}:${minute}`;
};

const formatTimeLabel = (value) => {
  const { hour, minute, period } = parseTimeParts(value);
  return `${hour}:${minute} ${period}`;
};

function ConsultationTimePicker({ id, label, value, onChange, onDone, disabled }) {
  const [isOpen, setIsOpen] = useState(false);
  const timeParts = parseTimeParts(value);

  const updatePart = (part, nextValue) => {
    onChange(formatTimeValue({ ...timeParts, [part]: nextValue }));
  };

  return (
    <div className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={`${label}: ${timeParts.hour}:${timeParts.minute} ${timeParts.period}`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(open => !open)}
        className="flex h-9 w-[112px] items-center justify-between gap-1 rounded-lg border border-blue-200 bg-white px-2 text-xs font-bold text-blue-950 shadow-sm transition hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
      >
        <span>{timeParts.hour}:{timeParts.minute} {timeParts.period}</span>
        <ChevronRight size={13} className={`text-blue-500 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-40 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-black text-blue-950">{label}</span>
            <Clock size={14} className="text-blue-600" />
          </div>
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
            <label className="text-[9px] font-bold uppercase tracking-wide text-slate-500">
              Hour
              <select
                aria-label={`${label} hour`}
                value={timeParts.hour}
                disabled={disabled}
                onChange={event => updatePart('hour', event.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-sm font-bold text-blue-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                {Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0')).map(hour => (
                  <option key={hour} value={hour}>{hour}</option>
                ))}
              </select>
            </label>
            <label className="text-[9px] font-bold uppercase tracking-wide text-slate-500">
              Minute
              <select
                aria-label={`${label} minute`}
                value={timeParts.minute}
                disabled={disabled}
                onChange={event => updatePart('minute', event.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-sm font-bold text-blue-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                {Array.from({ length: 12 }, (_, index) => String(index * 5).padStart(2, '0')).map(minute => (
                  <option key={minute} value={minute}>{minute}</option>
                ))}
              </select>
            </label>
            <div className="flex flex-col gap-1 pt-3">
              {['AM', 'PM'].map(period => (
                <button
                  key={period}
                  type="button"
                  disabled={disabled}
                  aria-pressed={timeParts.period === period}
                  onClick={() => updatePart('period', period)}
                  className={`h-4 rounded px-2 text-[9px] font-black transition ${timeParts.period === period ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-blue-50'}`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setIsOpen(false);
              onDone();
            }}
            className="mt-3 w-full rounded-lg bg-blue-900 py-2 text-xs font-bold text-white transition hover:bg-blue-950 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}

/* CUSTOM DROPDOWN CALENDAR COMPONENT */
function CustomDatePicker({ value, minDateStr, allowedDays, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const initialDate = value ? parseDateLocal(value) : new Date();
  const [currentMonth, setCurrentMonth] = useState(initialDate.getMonth());
  const [currentYear, setCurrentYear] = useState(initialDate.getFullYear());

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const getDaysInMonth = () => {
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    
    const days = [];
    const startPadding = firstDay.getDay();
    for (let i = 0; i < startPadding; i++) {
      days.push(null);
    }
    for (let d = 1; d <= lastDay.getDate(); d++) {
      days.push(new Date(currentYear, currentMonth, d));
    }
    return days;
  };

  const days = getDaysInMonth();

  return (
    <div className="relative flex flex-col gap-1.5" ref={containerRef}>
      <span className="mb-1.5 flex min-h-[14px] items-center text-[9px] font-black uppercase tracking-wider text-blue-500">
        Target Date
      </span>
      <button 
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-9 items-center gap-x-2 rounded-2xl border border-blue-100 bg-blue-50/50 px-3 shadow-sm transition hover:bg-blue-50 cursor-pointer"
      >
        <CalendarIcon size={14} className="shrink-0 text-blue-600" />
        <span className="text-xs font-bold text-blue-900">{value}</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 bg-white border border-slate-200 shadow-xl rounded-2xl p-4 z-50 w-72 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex justify-between items-center mb-4">
            <button 
              type="button" 
              onClick={handlePrevMonth}
              className="p-1 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronLeft size={16} className="text-slate-600" />
            </button>
            <span className="text-xs font-black text-slate-800">
              {MONTHS[currentMonth]} {currentYear}
            </span>
            <button 
              type="button" 
              onClick={handleNextMonth}
              className="p-1 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronRight size={16} className="text-slate-600" />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[10px] font-black text-slate-400 uppercase mb-2">
            <span>Su</span><span>M</span><span>T</span><span>W</span><span>Th</span><span>F</span><span>Sa</span>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {days.map((date, idx) => {
              if (!date) return <div key={`empty-${idx}`} />;

              const formatted = formatDateLocal(date);
              const dayIdx = date.getDay();
              const isPast = formatted < minDateStr;
              const isAllowedDay = allowedDays.includes(dayIdx);
              const isDisabled = isPast || !isAllowedDay;
              const isSelected = value === formatted;

              return (
                <button
                  key={formatted}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    onChange(formatted);
                    setIsOpen(false);
                  }}
                  className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center transition-all ${
                    isSelected 
                      ? 'bg-blue-900 text-white shadow-md' 
                      : isDisabled 
                        ? 'opacity-20 pointer-events-none cursor-not-allowed bg-slate-50 text-slate-300' 
                        : 'hover:bg-blue-50 text-blue-900 cursor-pointer'
                  }`}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* MAIN CLINIC SCHEDULES PAGE */
export default function SchedulesPage() {
  const [services, setServices] = useState(CONSULTATION_SERVICES);
  const [editingSlotServiceId, setEditingSlotServiceId] = useState(null);
  const [pendingSlots, setPendingSlots] = useState({});
  const [savingSlotsServiceId, setSavingSlotsServiceId] = useState(null);
  const [pendingHours, setPendingHours] = useState({});
  const [hoursSaveStatus, setHoursSaveStatus] = useState({});
  const [saveToast, setSaveToast] = useState({ show: false, type: '', message: '' });

  const showSaveToast = (type, message) => {
    setSaveToast({ show: true, type, message });
    setTimeout(() => setSaveToast({ show: false, type: '', message: '' }), 4500);
  };
  
  const getTodayString = () => {
    const today = new Date();
    return formatDateLocal(today);
  };

  const getWeekdayIndex = (dateString) => {
    return parseDateLocal(dateString).getDay();
  };

  const findNearestValidDate = (startDateStr, allowedDays) => {
    if (allowedDays.length === 0) return startDateStr;
    
    let current = parseDateLocal(startDateStr);
    for (let i = 0; i < 365; i++) {
      const currentStr = formatDateLocal(current);
      const dayIndex = getWeekdayIndex(currentStr);
      
      if (allowedDays.includes(dayIndex)) {
        return currentStr;
      }
      current.setDate(current.getDate() + 1);
    }
    return startDateStr;
  };

  const [selectedDates, setSelectedDates] = useState(() => {
    const initialDates = {};
    CONSULTATION_SERVICES.forEach(s => {
      initialDates[s.id] = findNearestValidDate(getTodayString(), s.allowedDays);
    });
    return initialDates;
  });

  const handleDateChange = (serviceId, dateValue) => {
    setSelectedDates(prev => ({ ...prev, [serviceId]: dateValue }));
    setEditingSlotServiceId(current => current === serviceId ? null : current);
  };

  const handleHoursChange = (serviceId, field, value) => {
    const service = services.find(item => item.id === serviceId);
    if (!service) return;
    const targetDate = selectedDates[serviceId];
    const savedHours = service.dateHours[targetDate] || {
      startTime: service.startTime,
      endTime: service.endTime
    };

    setPendingHours(prev => ({
      ...prev,
      [serviceId]: {
        ...prev[serviceId],
        [targetDate]: {
          ...prev[serviceId]?.[targetDate],
          startTime: prev[serviceId]?.[targetDate]?.startTime ?? savedHours.startTime,
          endTime: prev[serviceId]?.[targetDate]?.endTime ?? savedHours.endTime,
          [field]: value
        }
      }
    }));
    setHoursSaveStatus(prev => ({
      ...prev,
      [serviceId]: { ...prev[serviceId], [targetDate]: 'idle' }
    }));
  };

  const handleSaveHours = (serviceId) => {
    const targetDate = selectedDates[serviceId];
    const hours = pendingHours[serviceId]?.[targetDate];
    const service = services.find(item => item.id === serviceId);
    if (!service) return;
    if (!hours) {
      setHoursSaveStatus(prev => ({
        ...prev,
        [serviceId]: { ...prev[serviceId], [targetDate]: 'saved' }
      }));
      showSaveToast('success', `${service.title} consultation hours for ${targetDate} are already up to date.`);
      return;
    }
    if (hours.startTime >= hours.endTime) {
      setHoursSaveStatus(prev => ({
        ...prev,
        [serviceId]: { ...prev[serviceId], [targetDate]: 'error' }
      }));
      showSaveToast('error', 'Unable to save hours. The end time must be after the start time.');
      return;
    }

    setHoursSaveStatus(prev => ({
      ...prev,
      [serviceId]: { ...prev[serviceId], [targetDate]: 'saving' }
    }));
    showSaveToast('saving', `Saving consultation hours for ${service.title} on ${targetDate}...`);
    setTimeout(() => {
      setServices(prev => prev.map(item => (
        item.id === serviceId
          ? { ...item, dateHours: { ...item.dateHours, [targetDate]: hours } }
          : item
      )));
      setPendingHours(prev => {
        const nextServiceHours = { ...prev[serviceId] };
        delete nextServiceHours[targetDate];
        const next = { ...prev, [serviceId]: nextServiceHours };
        return next;
      });
      setHoursSaveStatus(prev => ({
        ...prev,
        [serviceId]: { ...prev[serviceId], [targetDate]: 'saved' }
      }));
      showSaveToast('success', `${service.title} consultation hours for ${targetDate} saved successfully.`);
    }, 700);
  };

  const handleDayToggle = (serviceId, dayIndex) => {
    setServices(prev => prev.map(s => {
      if (s.id === serviceId) {
        const isAlreadyAllowed = s.allowedDays.includes(dayIndex);
        let nextAllowedDays = isAlreadyAllowed
          ? s.allowedDays.filter(d => d !== dayIndex)
          : [...s.allowedDays, dayIndex].sort((a, b) => a - b);
        
        if (nextAllowedDays.length === 0) {
          nextAllowedDays = [dayIndex];
        }

        const currentTargetDate = selectedDates[serviceId];
        const currentDayIndex = getWeekdayIndex(currentTargetDate);
        if (!nextAllowedDays.includes(currentDayIndex)) {
          const newValidDate = findNearestValidDate(currentTargetDate, nextAllowedDays);
          setSelectedDates(prev => ({ ...prev, [serviceId]: newValidDate }));
        }
        
        return { ...s, allowedDays: nextAllowedDays };
      }
      return s;
    }));
  };

  const handleStartEditingSlots = (serviceId) => {
    const targetDate = selectedDates[serviceId];
    const service = services.find(item => item.id === serviceId);
    if (!service) return;

    const currentCapacity = service.dateSlots[targetDate] !== undefined
      ? service.dateSlots[targetDate]
      : service.defaultCapacity;
    setPendingSlots(prev => ({
      ...prev,
      [serviceId]: {
        ...prev[serviceId],
        [targetDate]: String(currentCapacity)
      }
    }));
    setEditingSlotServiceId(serviceId);
  };

  const handleSlotsInputChange = (serviceId, value) => {
    const targetDate = selectedDates[serviceId];
    setPendingSlots(prev => ({
      ...prev,
      [serviceId]: {
        ...prev[serviceId],
        [targetDate]: value
      }
    }));
  };

  const handleSaveSlots = (serviceId) => {
    const targetDate = selectedDates[serviceId];
    const value = pendingSlots[serviceId]?.[targetDate];
    const nextCapacity = Number.parseInt(value, 10);
    const service = services.find(item => item.id === serviceId);
    if (!service) return;
    if (value === '' || !Number.isInteger(nextCapacity) || nextCapacity < 0) {
      showSaveToast('error', 'Unable to save slots. Enter a valid non-negative whole number.');
      return;
    }

    setSavingSlotsServiceId(serviceId);
    showSaveToast('saving', `Saving slot capacity for ${service.title} on ${targetDate}...`);
    setTimeout(() => {
      setServices(prev => prev.map(item => (
        item.id === serviceId
          ? { ...item, dateSlots: { ...item.dateSlots, [targetDate]: nextCapacity } }
          : item
      )));
      setPendingSlots(prev => {
        const nextServiceSlots = { ...prev[serviceId] };
        delete nextServiceSlots[targetDate];
        return { ...prev, [serviceId]: nextServiceSlots };
      });
      setEditingSlotServiceId(null);
      setSavingSlotsServiceId(null);
      showSaveToast('success', `${service.title} slot capacity for ${targetDate} saved successfully.`);
    }, 700);
  };

  return (
    <div className="bg-white rounded-3xl border border-blue-100 shadow-sm overflow-hidden">
      {saveToast.show && (
        <div
          role={saveToast.type === 'error' ? 'alert' : 'status'}
          aria-live={saveToast.type === 'error' ? 'assertive' : 'polite'}
          className={`fixed right-8 top-8 z-50 flex w-full max-w-lg items-center gap-5 rounded-3xl border-2 px-6 py-5 shadow-2xl animate-in fade-in slide-in-from-top-6 duration-300 ${
            saveToast.type === 'error'
              ? 'border-red-400 bg-red-50 text-red-950 shadow-red-100'
              : saveToast.type === 'saving'
                ? 'border-blue-400 bg-blue-50 text-blue-950 shadow-blue-100'
                : 'border-emerald-400 bg-emerald-50 text-emerald-950 shadow-emerald-100'
          }`}
        >
          {saveToast.type === 'saving'
            ? <Loader2 className="shrink-0 animate-spin text-blue-600" size={32} />
            : saveToast.type === 'error'
              ? <AlertCircle className="shrink-0 text-red-600" size={32} />
              : <CheckCircle2 className="shrink-0 text-emerald-600" size={32} />}
          <div className="flex-1">
            <h4 className="text-xs font-black uppercase tracking-widest opacity-85">
              {saveToast.type === 'saving' ? 'Saving' : saveToast.type === 'error' ? 'Unable to Save' : 'Success'}
            </h4>
            <p className="mt-1.5 text-sm font-bold leading-relaxed">{saveToast.message}</p>
          </div>
        </div>
      )}
      <div className="p-6 border-b border-blue-50 bg-blue-50/20 flex justify-between items-center">
        <div>
          <h3 className="text-base font-black text-blue-950">Active Clinic Schedules</h3>
          <p className="text-xs text-blue-600/80 font-medium mt-0.5">Configure operational days and assign dynamic daily patient booking slot caps</p>
        </div>
        <span className="text-xs font-black text-blue-900 bg-blue-50 border border-blue-100 px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1">
          <Layers size={12} /> Live Scheduling Setup
        </span>
      </div>

      <div className="p-6 divide-y divide-blue-50">
        {services.map(service => {
          const currentTargetDate = selectedDates[service.id];
          const savedHours = service.dateHours[currentTargetDate] || {
            startTime: service.startTime,
            endTime: service.endTime
          };
          const draftHours = pendingHours[service.id]?.[currentTargetDate] || savedHours;
          const hasPendingHours = draftHours.startTime !== savedHours.startTime || draftHours.endTime !== savedHours.endTime;
          const hasValidHours = draftHours.startTime < draftHours.endTime;
          const saveStatus = hoursSaveStatus[service.id]?.[currentTargetDate] || 'idle';
          const savedSlots = service.dateSlots[currentTargetDate] !== undefined 
            ? service.dateSlots[currentTargetDate]
            : service.defaultCapacity;
          const isEditingSlots = editingSlotServiceId === service.id;
          const displaySlots = isEditingSlots
            ? pendingSlots[service.id]?.[currentTargetDate] ?? String(savedSlots)
            : savedSlots;

          // Compute string of selected days: "Mondays, Tuesdays" etc.
          const formattedDaysText = service.allowedDays
            .map(d => WEEKDAYS.find(w => w.index === d)?.fullName + 's')
            .join(', ');

          return (
            <div key={service.id} className="flex flex-col lg:flex-row lg:items-start justify-between py-6 first:pt-2 last:pb-2 gap-4">
              
              {/* Left Column: Context & Weekday Availability */}
              <div className="space-y-3 flex-1">
                <div>
                  <h4 className="font-bold text-sm text-blue-950">{service.title}</h4>
                  <p className="text-xs text-blue-600 font-semibold mt-0.5">
                    Shift hours on {currentTargetDate}: {formatTimeLabel(savedHours.startTime)} - {formatTimeLabel(savedHours.endTime)}
                  </p>
                </div>

                {/* Dynamic Weekday Label and Grid Matrix */}
                <div className="space-y-1 bg-slate-50/50 p-3 rounded-2xl border border-slate-100 max-w-md">
                  <span className="text-xs font-black text-blue-900 block min-h-[16px]">
                    {formattedDaysText || "No operating days selected"}
                  </span>
                  <span className="text-[9px] font-black tracking-wider text-slate-400 uppercase block pb-1">
                    Weekly Schedule Matrix
                  </span>
                  
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAYS.map(day => {
                      const isActive = service.allowedDays.includes(day.index);
                      return (
                        <button
                          key={day.index}
                          type="button"
                          onClick={() => handleDayToggle(service.id, day.index)}
                          className={`w-8 h-8 rounded-xl text-xs font-bold transition flex items-center justify-center border cursor-pointer select-none ${
                            isActive 
                              ? 'bg-blue-900 border-blue-950 text-white shadow-sm' 
                              : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50 hover:text-blue-950'
                          }`}
                        >
                          {day.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: Hours, Calendar Dropdown and Counter Adjusters */}
              <div className="flex flex-wrap items-start gap-4 justify-between lg:justify-end shrink-0 lg:pt-1">

                <div className="flex flex-col gap-1.5">
                  <span className="mb-1.5 flex min-h-[14px] items-center gap-1 text-[9px] font-black tracking-wider text-blue-500 uppercase">
                    <Clock size={12} /> Consultation Hours
                  </span>
                  <div className="flex items-center gap-1.5">
                    <ConsultationTimePicker
                      id={`${service.id}-start-time`}
                      label={`Start time for ${service.title}`}
                      value={draftHours.startTime}
                      onChange={(value) => handleHoursChange(service.id, 'startTime', value)}
                      onDone={() => handleSaveHours(service.id)}
                      disabled={saveStatus === 'saving'}
                    />
                    <span className="text-xs font-semibold text-slate-400">to</span>
                    <ConsultationTimePicker
                      id={`${service.id}-end-time`}
                      label={`End time for ${service.title}`}
                      value={draftHours.endTime}
                      onChange={(value) => handleHoursChange(service.id, 'endTime', value)}
                      onDone={() => handleSaveHours(service.id)}
                      disabled={saveStatus === 'saving'}
                    />
                  </div>
                  <span className={`inline-flex min-h-4 items-center justify-end gap-1 text-[10px] font-semibold ${
                    saveStatus === 'saved' && !hasPendingHours
                      ? 'text-emerald-700'
                      : saveStatus === 'error' || (hasPendingHours && !hasValidHours)
                        ? 'text-red-600'
                        : hasPendingHours
                          ? 'text-amber-700'
                          : 'text-slate-400'
                  }`} role="status" aria-live="polite">
                    {saveStatus === 'saved' && !hasPendingHours
                      ? 'Hours saved'
                      : saveStatus === 'error' || (hasPendingHours && !hasValidHours)
                        ? <><AlertCircle size={11} /> End time must be after start time</>
                        : saveStatus === 'saving'
                          ? <><Loader2 size={11} className="animate-spin" /> Saving hours</>
                        : hasPendingHours
                          ? 'Unsaved changes'
                          : 'Current hours'}
                  </span>
                </div>
                
                <CustomDatePicker 
                  value={currentTargetDate}
                  minDateStr={getTodayString()}
                  allowedDays={service.allowedDays}
                  onChange={(dateStr) => handleDateChange(service.id, dateStr)}
                />

                <div className="flex flex-col items-center min-w-[150px]">
                  <span className="mb-1.5 flex min-h-[14px] items-center justify-center text-center text-[10px] font-black tracking-widest text-blue-600 uppercase">
                    Slots on {currentTargetDate === getTodayString() ? 'Today' : currentTargetDate}
                  </span>
                  <div className="flex items-center gap-2 w-full justify-center">
                    {isEditingSlots ? (
                      <input
                        type="number"
                        min="0"
                        inputMode="numeric"
                        autoFocus
                        value={displaySlots}
                        onChange={(e) => handleSlotsInputChange(service.id, e.target.value)}
                        className="w-14 h-9 rounded-lg border border-blue-200 bg-white px-2 text-center text-sm font-black text-blue-950 shadow-sm outline-none ring-0 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    ) : (
                      <span className="w-14 h-9 rounded-lg border border-blue-200 bg-blue-50/50 px-2 flex items-center justify-center text-sm font-black text-blue-950 shadow-sm">
                        {displaySlots === '' ? '—' : displaySlots}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => isEditingSlots ? handleSaveSlots(service.id) : handleStartEditingSlots(service.id)}
                      disabled={savingSlotsServiceId === service.id || (isEditingSlots && (displaySlots === '' || !Number.isInteger(Number(displaySlots)) || Number(displaySlots) < 0))}
                      aria-label={isEditingSlots ? `Save slot capacity for ${service.title}` : `Edit slot capacity for ${service.title}`}
                      title={isEditingSlots ? 'Save slot capacity' : 'Edit slot capacity'}
                      className={`p-1.5 rounded-lg border shadow-sm active:scale-95 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${isEditingSlots ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
                    >
                      {savingSlotsServiceId === service.id
                        ? <Loader2 size={13} className="animate-spin" />
                        : isEditingSlots ? <Check size={13} /> : <Edit3 size={13} />}
                    </button>
                  </div>
                </div>

              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}