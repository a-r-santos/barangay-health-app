import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Text, View, TextInput, TouchableOpacity, ScrollView, StatusBar, Modal, Alert, Keyboard, Platform, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fetchClinicServices } from '../lib/services';
import { supabase } from '../lib/supabase';
import {
  createPatientAppointment,
  getServiceDateAvailability,
  getServiceMonthAvailability,
  lookupPatientStatus,
} from '../lib/patientPortal';
import { dateOfBirthToISO, formatDateOfBirthInput } from '../utils/dateOfBirth';

export default function BookingScreen({ onGoBack }) {
  const insets = useSafeAreaInsets();
  const statusBarHeight = Platform.OS === 'android' 
    ? (StatusBar.currentHeight || 0) 
    : insets.top;

  const [selectedService, setSelectedService] = useState(null);
  const [services, setServices] = useState([]);
  const [servicesError, setServicesError] = useState('');
  const [isLoadingServices, setIsLoadingServices] = useState(true);
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  
  const TODAY = new Date();
  TODAY.setHours(0, 0, 0, 0);

  const [currentYear, setCurrentYear] = useState(TODAY.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(TODAY.getMonth());
  const [step, setStep] = useState('calendar'); 
  const [patientIdInput, setPatientIdInput] = useState('');
  const [patientDateOfBirth, setPatientDateOfBirth] = useState('');
  const [showFastPicker, setShowFastPicker] = useState(false);
  const [showConfirmationDialog, setShowConfirmationDialog] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [confirmationSummary, setConfirmationSummary] = useState(null);
  const [isPreparingConfirmation, setIsPreparingConfirmation] = useState(false);
  const [isSavingReservation, setIsSavingReservation] = useState(false);
  const [isCheckingDate, setIsCheckingDate] = useState(false);
  const [isLoadingMonthAvailability, setIsLoadingMonthAvailability] = useState(false);
  const [monthAvailability, setMonthAvailability] = useState({});

  const loadServices = useCallback(async () => {
    setIsLoadingServices(true);
    setServicesError('');
    try {
      setServices(await fetchClinicServices());
    } catch (error) {
      console.error('Unable to load clinic services from Supabase:', error);
      setServicesError('Unable to load services. Check your connection and try again.');
    } finally {
      setIsLoadingServices(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  useEffect(() => {
    if (!selectedService || !showCalendar) return undefined;
    let isMounted = true;
    let isInitialLoad = true;
    const refreshSchedulesAndAvailability = async () => {
      try {
        const loadedServices = await fetchClinicServices();
        if (!isMounted) return;
        setServices(loadedServices);
        const updatedService = loadedServices.find(service => service.id === selectedService.id);
        if (updatedService) setSelectedService(updatedService);
        const availability = await getServiceMonthAvailability(selectedService.id, currentYear, currentMonth);
        if (isMounted) setMonthAvailability(availability || {});
      } catch (error) {
        console.error('Unable to refresh clinic schedules and availability:', error);
      }
    };
    const loadMonthAvailability = async () => {
      if (isInitialLoad) setIsLoadingMonthAvailability(true);
      try {
        const availability = await getServiceMonthAvailability(selectedService.id, currentYear, currentMonth);
        if (isMounted) setMonthAvailability(availability || {});
      } catch (error) {
        console.error('Unable to load appointment availability for the selected month:', error);
        if (isMounted && isInitialLoad) {
          Alert.alert('Availability Check Failed', 'Unable to load available slots. Please try again.');
          setShowCalendar(false);
        }
      } finally {
        if (isMounted && isInitialLoad) setIsLoadingMonthAvailability(false);
        isInitialLoad = false;
      }
    };

    setMonthAvailability({});
    loadMonthAvailability();
    const channel = supabase
      .channel(`mobile-booking-${selectedService.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'services' }, refreshSchedulesAndAvailability)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'service_schedule_overrides' }, refreshSchedulesAndAvailability)
      .subscribe(status => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.error(`Booking schedule realtime subscription failed: ${status}`);
        }
      });

    const intervalId = setInterval(loadMonthAvailability, 15000);
    const appStateSubscription = AppState.addEventListener('change', state => {
      if (state === 'active') loadMonthAvailability();
    });

    return () => {
      isMounted = false;
      clearInterval(intervalId);
      appStateSubscription.remove();
      supabase.removeChannel(channel);
    };
  }, [selectedService, currentYear, currentMonth, showCalendar]);

  const monthsList = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const daysOfWeek = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const availableYears = [TODAY.getFullYear(), TODAY.getFullYear() + 1, TODAY.getFullYear() + 2];

  const generateMonthDays = (year, month) => {
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    
    const daysArray = [];
    for (let i = 0; i < firstDayIndex; i++) {
      daysArray.push({ day: null });
    }
    for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
      const weekday = (firstDayIndex + dayNum - 1) % 7;
      daysArray.push({ day: dayNum, weekday });
    }
    return daysArray;
  };

  const currentMonthDays = generateMonthDays(currentYear, currentMonth);

  const getTodayStatus = (service) => {
    const todayKey = `${TODAY.getFullYear()}-${String(TODAY.getMonth() + 1).padStart(2, '0')}-${String(TODAY.getDate()).padStart(2, '0')}`;
    if (service?.dateOverrides?.[todayKey]?.is_closed) return 'Closed Today';
    const isAvailableDay = service?.availableDays?.includes(TODAY.getDay());
    if (!isAvailableDay) {
      return "No Clinic Scheduled Today";
    }
    const capacity = service.dateOverrides?.[todayKey]?.capacity ?? service.maxSlotsPerDay ?? 0;
    return capacity === 0 ? 'No appointment capacity today' : `Scheduled today · Capacity: ${capacity}`;
  };

  const timeToMinutes = (value) => {
    const match = String(value || '').trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
    if (!match) return null;

    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const period = match[3]?.toUpperCase();
    if (period) {
      hours = hours % 12 + (period === 'PM' ? 12 : 0);
    }
    return hours * 60 + minutes;
  };

  const getTimeSlotsForDate = (service, year, month, day) => {
    if (!service || !day) return [];
    const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const override = service.dateOverrides?.[dateKey];
    const start = timeToMinutes(override?.start_time || service.startTime);
    const end = timeToMinutes(override?.end_time || service.endTime);

    return (service.timeSlots || []).filter(time => {
      const minutes = timeToMinutes(time);
      return minutes !== null && (start === null || minutes >= start) && (end === null || minutes < end);
    });
  };

  const handleSelectService = (service) => {
    setSelectedService(service);
    setSelectedDate(null);
    setSelectedTime(null);
    setPatientIdInput('');
    setPatientDateOfBirth('');
    setStep('calendar');
    setCurrentYear(TODAY.getFullYear());
    setCurrentMonth(TODAY.getMonth());
    setShowCalendar(true);
  };

  const isPastDate = (dayNum) => {
    const checkDate = new Date(currentYear, currentMonth, dayNum);
    checkDate.setHours(0,0,0,0);
    const todayZero = new Date(TODAY);
    todayZero.setHours(0,0,0,0);
    return checkDate < todayZero;
  };

  const handleSelectDate = async (dateObj) => {
    if (!dateObj.day || !selectedService) return;
    
    const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(dateObj.day).padStart(2, '0')}`;
    const override = selectedService.dateOverrides?.[dateKey];
    const availableDays = selectedService.availableDays || [];
    const isAvailableDay = availableDays.includes(dateObj.weekday);
    if (isPastDate(dateObj.day)) {
      Alert.alert("Date Passed", "You cannot reserve a consultation slot for a date that has already passed.");
      return;
    }

    if (!isAvailableDay || override?.is_closed) {
      Alert.alert("Clinic Closed", "This clinical service is not scheduled on this day of the week.");
      return;
    }

    setIsCheckingDate(true);
    try {
      const appointmentDate = dateKey;
      const remainingSlots = await getServiceDateAvailability(selectedService.id, appointmentDate);
      setMonthAvailability(prev => ({ ...prev, [appointmentDate]: remainingSlots }));
      if (remainingSlots <= 0) {
        Alert.alert('Date Fully Booked', 'No appointment capacity remains for this service on the selected date.');
        return;
      }
      setSelectedDate(dateObj.day);
    } catch (error) {
      console.error('Unable to verify appointment availability:', error);
      Alert.alert('Availability Check Failed', 'Unable to check this date right now. Please try again.');
    } finally {
      setIsCheckingDate(false);
    }
  };

  const handleMonthChange = (direction) => {
    setSelectedDate(null);
    if (direction === 'next') {
      if (currentMonth === 11) {
        setCurrentMonth(0);
        setCurrentYear(prev => prev + 1);
      } else {
        setCurrentMonth(prev => prev + 1);
      }
    } else {
      if (currentMonth === 0) {
        setCurrentMonth(11);
        setCurrentYear(prev => prev - 1);
      } else {
        setCurrentMonth(prev => prev - 1);
      }
    }
  };

  const handleFastSelect = (monthIndex, year) => {
    const lastDayOfSelectedMonth = new Date(year, monthIndex + 1, 0);
    lastDayOfSelectedMonth.setHours(23, 59, 59, 999);
    
    if (lastDayOfSelectedMonth < TODAY) {
      Alert.alert("Invalid Choice", "Cannot navigate to a month that has completely passed.");
      return;
    }

    setCurrentMonth(monthIndex);
    setCurrentYear(year);
    setSelectedDate(null);
    setShowFastPicker(false);
  };

  const handleProceedToVerify = () => {
    if (!selectedDate) return;
    const availableTimeSlots = getTimeSlotsForDate(selectedService, currentYear, currentMonth, selectedDate);
    if (availableTimeSlots.length === 0) {
      Alert.alert('No Appointment Times', 'There are no appointment times available for this date.');
      return;
    }
    setSelectedTime(availableTimeSlots[0]);
    setStep('verify');
  };

  const handleConfirmBooking = async () => {
    Keyboard.dismiss();
    const cleanId = patientIdInput.trim().toUpperCase();
    const isoDateOfBirth = dateOfBirthToISO(patientDateOfBirth);

    if (!/^[A-Z]{3}\d{3}$/.test(cleanId) || !isoDateOfBirth) {
      Alert.alert(
        'Verify Patient Details',
        'Enter a valid Patient ID and date of birth in MM-DD-YYYY format.'
      );
      return;
    }

    if (!selectedTime) {
      Alert.alert("Select Time Slot", "Please pick an appointment time to complete your booking.");
      return;
    }

    setIsPreparingConfirmation(true);
    setShowConfirmationDialog(false);
    try {
      const patient = await lookupPatientStatus(cleanId, isoDateOfBirth);
      setConfirmationSummary({
        patientId: cleanId,
        patientDateOfBirth: isoDateOfBirth,
        patientName: patient.name,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        appointmentDate: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(selectedDate).padStart(2, '0')}`,
        dateLabel: `${monthsList[currentMonth]} ${selectedDate}, ${currentYear}`,
        time: selectedTime,
      });
      setIsPreparingConfirmation(false);
      setShowConfirmationDialog(true);
    } catch (error) {
      console.error('Unable to verify patient before booking:', error);
      Alert.alert('Patient Verification Failed', error.message || 'Check the Patient ID and date of birth.');
      setIsPreparingConfirmation(false);
    }
  };

  const finalizeReservation = async () => {
    const patientName = confirmationSummary?.patientName;
    const dateLabel = confirmationSummary?.dateLabel;
    const time = confirmationSummary?.time;

    if (!confirmationSummary) return;
    setIsSavingReservation(true);
    try {
      await createPatientAppointment({
        patientId: confirmationSummary.patientId,
        dateOfBirth: confirmationSummary.patientDateOfBirth,
        serviceId: confirmationSummary.serviceId,
        appointmentDate: confirmationSummary.appointmentDate,
        appointmentTime: confirmationSummary.time,
      });
      setMonthAvailability(prev => ({
        ...prev,
        [confirmationSummary.appointmentDate]: Math.max(
          (prev[confirmationSummary.appointmentDate] ?? 1) - 1,
          0,
        ),
      }));
    } catch (error) {
      console.error('Unable to save patient appointment:', error);
      Alert.alert('Booking Failed', error.message || 'The appointment could not be saved. Please try again.');
      return;
    } finally {
      setIsSavingReservation(false);
    }

    setShowConfirmationDialog(false);
    setShowCalendar(false);
    setShowSuccessDialog(true);
    setConfirmationSummary({
      patientName,
      dateLabel,
      time,
    });
  };

  return (
    <View 
      className="flex-1 bg-blue-50/50"
      style={{ paddingBottom: insets.bottom }}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      {/* Header with adjusted spacing below status bar */}
      <View 
        className="bg-blue-900 pb-5 px-4 flex-row items-center shadow-md"
        style={{ paddingTop: statusBarHeight + 12 }} 
      >
        <TouchableOpacity onPress={onGoBack} className="p-1">
          <MaterialCommunityIcons name="arrow-left" size={24} color="white" />
        </TouchableOpacity>
        <Text className="text-white text-lg font-bold flex-1 text-center mr-7 tracking-wide">
          Book Appointment
        </Text>
      </View>
      <ScrollView className="flex-1 px-4 py-6" showsVerticalScrollIndicator={false}>
        <View className="mb-6 px-1">
          <Text className="text-xl font-black text-blue-950">Select a Help Desk Service</Text>
          <Text className="text-blue-600/70 font-medium text-sm mt-1">
            Choose from the active Barangay medical services to schedule your appointment.
          </Text>
          <Text className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
            Services, schedules, and reservations use the clinic database.
          </Text>
        </View>

        <Text className="text-xs font-bold text-blue-900/50 tracking-widest uppercase mb-3 pl-1">
          Available Programs & Schedules
        </Text>

        {isLoadingServices ? (
          <View className="flex-row items-center justify-center rounded-3xl border border-blue-100 bg-white p-8">
            <ActivityIndicator color="#1e3a8a" />
            <Text className="ml-3 font-semibold text-blue-900">Loading services...</Text>
          </View>
        ) : servicesError ? (
          <View className="rounded-3xl border border-red-100 bg-white p-6">
            <Text className="text-center font-semibold text-red-700">{servicesError}</Text>
            <TouchableOpacity onPress={loadServices} className="mt-4 items-center rounded-xl bg-blue-900 py-3">
              <Text className="font-bold text-white">Try Again</Text>
            </TouchableOpacity>
          </View>
        ) : services.length === 0 ? (
          <View className="rounded-3xl border border-blue-100 bg-white p-6">
            <Text className="text-center font-semibold text-blue-900">No active services are available.</Text>
          </View>
        ) : (
        <View className="bg-white rounded-3xl shadow-sm border border-blue-100/50 overflow-hidden mb-8">
          {services.map((service, index) => {
            const todayStatusText = getTodayStatus(service);
            const isUnavailableToday = todayStatusText.includes('Closed') || todayStatusText.includes('No Clinic') || todayStatusText.includes('No appointment');

            return (
              <TouchableOpacity
                key={service.id}
                onPress={() => handleSelectService(service)}
                className={`flex-row items-center p-5 border-b border-blue-50 active:bg-blue-50/20 ${
                  index === services.length - 1 ? 'border-b-0' : ''
                }`}
              >
                <View className={`${service.bgColor || 'bg-blue-50'} p-3 rounded-xl mr-4`}>
                  <MaterialCommunityIcons name={service.icon} size={22} color={service.color || '#1e3a8a'} />
                </View>

                <View className="flex-1 pr-2">
                  <Text className="font-extrabold text-blue-950 text-[15px]">
                    {service.name}
                  </Text>
                  <Text className="text-blue-800 font-semibold text-xs mt-0.5">
                    {service.schedule}
                  </Text>
                  <Text className="text-blue-900/50 font-bold text-[10px] mt-1">
                    Attended by: {service.attendedBy}
                  </Text>
                  <Text className={`text-[11px] font-extrabold mt-2 ${
                    isUnavailableToday ? 'text-red-500' : 'text-emerald-600'
                  }`}>
                    {todayStatusText}
                  </Text>
                </View>

                <MaterialCommunityIcons name="chevron-right" size={22} color="#1e3a8a" />
              </TouchableOpacity>
            );
          })}
        </View>
        )}
      </ScrollView>

      {/* Slide up Modal */}
      {selectedService && (
        <Modal
          visible={showCalendar}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowCalendar(false)}
        >
          <View className="flex-1 justify-end bg-black/40">
            <View className="bg-white rounded-t-[36px] p-6 shadow-2xl">
              <View className="w-12 h-1.5 bg-blue-100 rounded-full align-center self-center mb-6" />

              <View className="flex-row justify-between items-center mb-5">
                <View className="flex-1 pr-4">
                  <Text className="text-xs font-bold text-blue-500 uppercase tracking-widest">
                    {step === 'calendar' ? 'Step 1: Choose Date' : 'Step 2: Time & Patient Verification'}
                  </Text>
                  <Text className="text-base font-black text-blue-950 mt-0.5">{selectedService.name}</Text>
                </View>
                <TouchableOpacity 
                  onPress={() => setShowCalendar(false)}
                  className="bg-blue-50 p-2.5 rounded-full"
                >
                  <MaterialCommunityIcons name="close" size={20} color="#1e3a8a" />
                </TouchableOpacity>
              </View>

              {step === 'calendar' && (
                <View>
                  <View className="flex-row gap-x-4 mb-5 px-1">
                    <View className="flex-row items-center gap-x-1.5">
                      <View className="w-3 h-3 rounded-full bg-emerald-500" />
                      <Text className="text-[11px] font-bold text-blue-900/60">Scheduled</Text>
                    </View>
                    <View className="flex-row items-center gap-x-1.5">
                      <View className="w-3 h-3 rounded-full bg-slate-200" />
                      <Text className="text-[11px] font-bold text-blue-900/60">Unavailable / Passed</Text>
                    </View>
                  </View>

                  <View className="flex-row justify-between items-center px-2 mb-4 bg-blue-50/50 py-2.5 rounded-xl border border-blue-100/30">
                    <TouchableOpacity onPress={() => handleMonthChange('prev')} className="p-1">
                      <MaterialCommunityIcons name="chevron-left" size={24} color="#1e3a8a" />
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      onPress={() => setShowFastPicker(true)} 
                      className="flex-row items-center gap-x-1 px-3 py-1 bg-blue-100/50 rounded-full border border-blue-200"
                    >
                      <Text className="text-sm font-black text-blue-950">
                        {monthsList[currentMonth]} {currentYear}
                      </Text>
                      <MaterialCommunityIcons name="menu-down" size={16} color="#1e3a8a" />
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => handleMonthChange('next')} className="p-1">
                      <MaterialCommunityIcons name="chevron-right" size={24} color="#1e3a8a" />
                    </TouchableOpacity>
                  </View>

                  <View className="flex-row mb-2">
                    {daysOfWeek.map((day, idx) => (
                      <View key={idx} className="flex-1 items-center">
                        <Text className="text-xs font-extrabold text-blue-900/40">{day}</Text>
                      </View>
                    ))}
                  </View>

                  <View className="flex-row flex-wrap mb-6">
                    {currentMonthDays.map((dateObj, idx) => {
                      if (!dateObj.day) {
                        return <View key={idx} className="w-[14.28%] aspect-square" />;
                      }

                      const availableDays = selectedService.availableDays || [];
                      const isAvailableDay = availableDays.includes(dateObj.weekday);
                      const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(dateObj.day).padStart(2, '0')}`;
                      const remainingSlots = monthAvailability[dateKey];
                      const dateIsPassed = isPastDate(dateObj.day);
                      const isAvailabilityKnown = remainingSlots !== undefined;
                      const isSelectable = isAvailableDay && remainingSlots > 0 && !dateIsPassed;
                      const isCurrentlySelected = selectedDate === dateObj.day;

                      return (
                        <TouchableOpacity
                          key={idx}
                          disabled={!isSelectable || isCheckingDate || isLoadingMonthAvailability || !isAvailabilityKnown}
                          onPress={() => handleSelectDate(dateObj)}
                          className="w-[14.28%] aspect-square p-1 items-center justify-center"
                        >
                          <View className={`w-10 h-10 rounded-full items-center justify-center border relative ${
                            isCurrentlySelected
                              ? 'bg-blue-900 border-blue-900'
                              : isSelectable
                                ? 'bg-emerald-50 border-emerald-300'
                                : 'bg-slate-50 border-slate-100'
                          }`}>
                            <Text className={`text-xs font-extrabold ${
                              isCurrentlySelected
                                ? 'text-white'
                                : isSelectable
                                  ? 'text-emerald-700'
                                  : dateIsPassed
                                    ? 'text-slate-300 line-through italic'
                                    : 'text-slate-300 line-through'
                            }`}>
                              {dateObj.day}
                            </Text>
                            {isAvailableDay && !dateIsPassed && isAvailabilityKnown && (
                              <Text className={`text-[8px] font-bold ${
                                isCurrentlySelected ? 'text-blue-100' : isSelectable ? 'text-emerald-700' : 'text-slate-400'
                              }`}>
                                {remainingSlots} left
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    disabled={!selectedDate || isCheckingDate}
                    onPress={handleProceedToVerify}
                    className={`py-4 rounded-2xl items-center ${
                      selectedDate ? 'bg-blue-900 shadow-md' : 'bg-blue-100'
                    }`}
                  >
                    <Text className={`font-bold text-base ${selectedDate ? 'text-white' : 'text-blue-300'}`}>
                      {isLoadingMonthAvailability
                        ? 'Loading available slots...'
                        : isCheckingDate
                        ? 'Checking availability...'
                        : selectedDate
                        ? 'Continue to Reservation'
                        : 'Select an Active Day'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {step === 'verify' && (
                <View className="pb-4">
                  <View className="bg-blue-50/50 border border-blue-100/50 p-4 rounded-2xl flex-row items-center mb-5">
                    <MaterialCommunityIcons name="calendar-check" size={24} color="#1e3a8a" className="mr-3" />
                    <View className="flex-1">
                      <Text className="text-xs text-blue-600/80 font-bold">Target Reservation Date</Text>
                      <Text className="text-base font-extrabold text-blue-950">
                        {monthsList[currentMonth]} {selectedDate}, {currentYear}
                      </Text>
                    </View>
                  </View>
                  <Text className="text-xs font-bold text-emerald-700 mb-4">
                    {monthAvailability[`${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(selectedDate).padStart(2, '0')}`]} slots remaining for this date.
                  </Text>

                  <Text className="text-sm font-bold text-blue-900/80 mb-2">
                    Select Appointment Time
                  </Text>
                  <View className="flex-row flex-wrap gap-2 mb-5">
                    {getTimeSlotsForDate(selectedService, currentYear, currentMonth, selectedDate).map((time) => {
                      const isSelectedTime = selectedTime === time;
                      return (
                        <TouchableOpacity
                          key={time}
                          onPress={() => setSelectedTime(time)}
                          className={`px-3 py-2.5 rounded-xl border flex-1 min-w-[22%] items-center ${
                            isSelectedTime 
                              ? 'bg-blue-950 border-blue-950' 
                              : 'bg-blue-50/30 border-blue-100'
                          }`}
                        >
                          <Text className={`text-xs font-black ${
                            isSelectedTime ? 'text-white' : 'text-blue-950'
                          }`}>
                            {time}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text className="text-sm font-bold text-blue-900/80 mb-2">
                    Enter Patient ID Number
                  </Text>
                  <View className="flex-row gap-x-2 mb-2">
                    <TextInput
                      className="flex-1 bg-blue-50/40 px-4 py-3.5 rounded-xl text-blue-950 font-bold border border-blue-100/50 focus:border-blue-500"
                      placeholder="Patient ID"
                      placeholderTextColor="#94a3b8"
                      value={patientIdInput}
                      onChangeText={value => setPatientIdInput(value.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 6))}
                      maxLength={6}
                      autoCapitalize="characters"
                      autoCorrect={false}
                    />
                  </View>

                  <Text className="text-sm font-bold text-blue-900/80 mb-2">
                    Date of Birth
                  </Text>
                  <TextInput
                    className="mb-3 bg-blue-50/40 px-4 py-3.5 rounded-xl text-blue-950 font-bold border border-blue-100/50 focus:border-blue-500"
                    placeholder="MM-DD-YYYY"
                    placeholderTextColor="#94a3b8"
                    value={patientDateOfBirth}
                    onChangeText={value => setPatientDateOfBirth(formatDateOfBirthInput(value))}
                    maxLength={10}
                    keyboardType="number-pad"
                    autoCorrect={false}
                  />
                  
                  <Text className="text-xs text-blue-600/70 font-semibold mb-6">
                    Your Patient ID and date of birth verify the booking against clinic records.
                  </Text>

                  <View className="flex-row gap-x-3">
                    <TouchableOpacity
                      onPress={() => setStep('calendar')}
                      className="flex-1 py-4 border border-blue-200 rounded-2xl items-center active:bg-blue-50"
                    >
                      <Text className="text-blue-700/80 font-bold text-base">Back to Calendar</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      disabled={!patientIdInput.trim() || !patientDateOfBirth || !selectedTime}
                      onPress={handleConfirmBooking}
                      className={`flex-1 py-4 rounded-2xl items-center justify-center ${
                        (patientIdInput.trim() && selectedTime) ? 'bg-emerald-600 shadow-md' : 'bg-slate-200'
                      }`}
                    >
                      <Text className={`font-bold text-base ${
                        (patientIdInput.trim() && selectedTime) ? 'text-white' : 'text-slate-400'
                      }`}>
                        Confirm & Reserve
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </View>
        </Modal>
      )}

      <Modal
        visible={isPreparingConfirmation}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsPreparingConfirmation(false)}
      >
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(15, 23, 42, 0.35)', paddingHorizontal: 24 }}>
          <View className="bg-white px-6 py-5 rounded-2xl items-center shadow-xl border border-blue-100" style={{ width: '100%', maxWidth: 280 }}>
            <ActivityIndicator size="large" color="#1d4ed8" />
            <Text className="mt-3 text-base font-black text-blue-900 text-center">Preparing reservation...</Text>
          </View>
        </View>
      </Modal>

      {/* Confirmation Modal */}
      <Modal
        visible={showConfirmationDialog}
        animationType="fade"
        transparent={true}
        onRequestClose={() => {
          if (!isSavingReservation) setShowConfirmationDialog(false);
        }}
      >
        <View className="flex-1 justify-center items-center bg-black/45 px-5">
          <View className="bg-white rounded-[30px] p-6 w-full shadow-2xl border border-blue-100">
            {isSavingReservation ? (
              <View className="items-center py-8">
                <ActivityIndicator size="large" color="#059669" />
                <Text className="mt-4 text-lg font-black text-blue-950 text-center">Booking appointment...</Text>
                <Text className="mt-2 text-sm text-blue-700 text-center">
                  Saving your reservation. Please wait.
                </Text>
              </View>
            ) : (
              <>
                <View className="items-center mb-5">
                  <View className="bg-amber-100 w-16 h-16 rounded-full items-center justify-center mb-3">
                    <MaterialCommunityIcons name="calendar-check" size={28} color="#1d4ed8" />
                  </View>
                  <Text className="text-xl font-black text-blue-950 text-center">Confirm Reservation</Text>
                </View>

                <View className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-5">
                  <Text className="text-xs font-black uppercase tracking-widest text-blue-600">Appointment Summary</Text>
                  <Text className="mt-2 text-base font-extrabold text-blue-950">
                    {confirmationSummary?.serviceName}
                  </Text>
                  <Text className="mt-1 text-sm font-semibold text-blue-700">
                    {confirmationSummary?.patientName}
                  </Text>
                  <Text className="mt-2 text-sm text-blue-800 font-semibold">
                    {confirmationSummary?.dateLabel} • {confirmationSummary?.time}
                  </Text>
                </View>

                <Text className="text-sm text-blue-700 leading-6 text-center px-2 mb-5">
                  Confirm to save this appointment to the clinic database.
                </Text>

                <View className="flex-row gap-x-3">
                  <TouchableOpacity
                    onPress={() => setShowConfirmationDialog(false)}
                    className="flex-1 py-3.5 border border-blue-200 rounded-2xl items-center"
                  >
                    <Text className="text-blue-700 font-bold text-base">Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={finalizeReservation}
                    disabled={isSavingReservation}
                    className="flex-1 py-3.5 bg-emerald-600 rounded-2xl items-center shadow-md"
                  >
                    <Text className="text-white font-black text-base">Confirm & Book</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal
        visible={showSuccessDialog}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowSuccessDialog(false)}
      >
        <View className="flex-1 justify-center items-center bg-black/45 px-5">
          <View className="bg-white rounded-[30px] p-6 w-full shadow-2xl border border-emerald-100">
            <View className="items-center mb-4">
              <View className="bg-emerald-100 w-16 h-16 rounded-full items-center justify-center mb-3">
                <MaterialCommunityIcons name="check-circle" size={30} color="#059669" />
              </View>
              <Text className="text-2xl font-black text-emerald-700">Booked!</Text>
            </View>

            <Text className="text-center text-blue-950 font-bold text-base leading-7">
              Reservation confirmed for {confirmationSummary?.patientName}
            </Text>
            <Text className="mt-2 text-center text-sm text-blue-700 font-semibold">
              {confirmationSummary?.dateLabel} at {confirmationSummary?.time}
            </Text>

            <TouchableOpacity
              onPress={() => setShowSuccessDialog(false)}
              className="mt-6 py-3.5 bg-emerald-600 rounded-2xl items-center"
            >
              <Text className="text-white font-black text-base">Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Fast Selection Dropdown */}
      <Modal
        visible={showFastPicker}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowFastPicker(false)}
      >
        <View className="flex-1 justify-center items-center bg-black/60 px-6">
          <View className="bg-white rounded-3xl w-full max-h-[80%] overflow-hidden p-6 shadow-2xl">
            <View className="flex-row justify-between items-center mb-4 pb-2 border-b border-blue-100">
              <Text className="text-lg font-black text-blue-950">Jump to Month</Text>
              <TouchableOpacity onPress={() => setShowFastPicker(false)} className="bg-blue-50 p-2 rounded-full">
                <MaterialCommunityIcons name="close" size={18} color="#1e3a8a" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {availableYears.map((year) => (
                <View key={year} className="mb-6">
                  <Text className="text-sm font-black text-blue-500 mb-2.5 tracking-wider px-1">
                    {year}
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {monthsList.map((monthName, idx) => {
                      const isSelectedMonth = currentMonth === idx && currentYear === year;
                      const lastDay = new Date(year, idx + 1, 0);
                      lastDay.setHours(23, 59, 59, 999);
                      const isPast = lastDay < TODAY;

                      return (
                        <TouchableOpacity
                          key={idx}
                          disabled={isPast}
                          onPress={() => handleFastSelect(idx, year)}
                          className={`w-[31%] py-3 rounded-xl items-center border ${
                            isSelectedMonth
                              ? 'bg-blue-900 border-blue-900'
                              : isPast
                                ? 'bg-slate-50 border-slate-100 opacity-40'
                                : 'bg-blue-50/50 border-blue-100'
                          }`}
                        >
                          <Text className={`text-xs font-bold ${
                            isSelectedMonth 
                              ? 'text-white' 
                              : isPast 
                                ? 'text-slate-300 line-through' 
                                : 'text-blue-900'
                          }`}>
                            {monthName.substring(0, 3)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}