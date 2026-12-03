import React, { useState } from 'react';
import { Text, View, TextInput, TouchableOpacity, ScrollView, StatusBar, Keyboard, Platform, ActivityIndicator, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { lookupPatientStatus } from '../lib/patientPortal';
import { dateOfBirthToISO, formatDateOfBirthInput } from '../utils/dateOfBirth';

export default function LookupScreen({ onGoBack }) {
  const [searchId, setSearchId] = useState('');
  const [patientData, setPatientData] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [lookupError, setLookupError] = useState('');

  const insets = useSafeAreaInsets();
  const statusBarHeight = Platform.OS === 'android' 
    ? (StatusBar.currentHeight || 0) 
    : insets.top;
  const patientHistory = Array.isArray(patientData?.history) ? patientData.history : [];
  const patientAppointments = Array.isArray(patientData?.appointments)
    ? patientData.appointments
    : patientData?.activeAppointment
      ? [patientData.activeAppointment]
      : [];

  const handleLookup = async () => {
    Keyboard.dismiss();
    if (!searchId.trim() || !dateOfBirth) {
      Alert.alert('Information Required', 'Enter your Patient ID and date of birth.');
      return;
    }

    const isoDateOfBirth = dateOfBirthToISO(dateOfBirth);
    if (!isoDateOfBirth) {
      Alert.alert('Invalid Date of Birth', 'Enter your date of birth as MM-DD-YYYY using numbers only.');
      return;
    }

    setIsSearching(true);
    setHasSearched(false);
    setLookupError('');

    const cleanId = searchId.trim().toUpperCase();
    try {
      if (!/^[A-Z]{3}\d{3}$/.test(cleanId)) {
        throw new Error('Patient ID or date of birth did not match a record.');
      }
      setPatientData(await lookupPatientStatus(cleanId, isoDateOfBirth));
      setHasSearched(true);
    } catch (error) {
      console.error('Unable to look up patient appointment status:', error);
      setPatientData(null);
      if (error.code !== 'P0001' && error.message !== 'Patient ID or date of birth did not match a record.') {
        setLookupError('The clinic database could not be reached. Please try again later.');
      }
      setHasSearched(true);
    } finally {
      setIsSearching(false);
    }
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
          Appointment Status
        </Text>
      </View>

      <ScrollView className="flex-1 px-4 py-6" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View className="bg-white p-6 rounded-3xl shadow-sm border border-blue-100/50 mb-6">
          <Text className="text-sm font-bold text-blue-900/80 mb-2">
            Enter Patient ID Number
          </Text>
          <View className="flex-row gap-x-2">
            <TextInput
              className="flex-1 bg-blue-50/40 px-4 py-3 rounded-xl text-blue-950 font-bold border border-blue-100/50 focus:border-blue-500"
              placeholder="Patient ID"
              placeholderTextColor="#94a3b8"
              value={searchId}
              onChangeText={value => setSearchId(value.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 6))}
              maxLength={6}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            <TouchableOpacity 
              className="bg-blue-900 px-5 rounded-xl justify-center items-center active:bg-blue-800"
              onPress={handleLookup}
              disabled={isSearching}
              style={{ opacity: isSearching ? 0.7 : 1 }}
            >
              {isSearching ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <MaterialCommunityIcons name="magnify" size={24} color="white" />
              )}
            </TouchableOpacity>
          </View>
          <TextInput
            className="mt-3 bg-blue-50/40 px-4 py-3 rounded-xl text-blue-950 font-bold border border-blue-100/50 focus:border-blue-500"
            placeholder="Date of birth (MM-DD-YYYY)"
            placeholderTextColor="#94a3b8"
            value={dateOfBirth}
            onChangeText={value => setDateOfBirth(formatDateOfBirthInput(value))}
            maxLength={10}
            keyboardType="number-pad"
            autoCorrect={false}
          />
          {isSearching ? (
            <View className="mt-3 flex-row items-center justify-center py-2 rounded-xl bg-blue-50 border border-blue-100">
              <ActivityIndicator size="small" color="#1d4ed8" />
              <Text className="ml-2 text-sm font-bold text-blue-900">Searching patient record...</Text>
            </View>
          ) : (
            <Text className="text-xs text-blue-600/70 mt-2 font-medium">
              Enter your Patient ID and date of birth to verify your appointment status.
            </Text>
          )}
        </View>

        {hasSearched && (
          patientData ? (
            <View>
              <View className="mb-4 pl-1">
                <Text className="text-xs font-bold text-blue-900/50 tracking-widest uppercase">Patient Name</Text>
                <Text className="text-2xl font-black text-blue-950 mt-0.5">{patientData.name}</Text>
              </View>

              <Text className="text-xs font-bold text-blue-900/50 tracking-widest uppercase mb-2 pl-1">Appointment Status</Text>
              {patientAppointments.length > 0 ? (
                patientAppointments.map((appointment, index) => (
                  <View key={appointment.id || `${appointment.date}-${appointment.time}-${index}`} className="bg-white p-5 rounded-3xl shadow-sm border border-blue-100/50 mb-3">
                    <View className="flex-row justify-between items-start border-b border-blue-50 pb-4 mb-4">
                      <View>
                        <Text className="font-extrabold text-blue-950 text-base">{appointment.service}</Text>
                        <Text className="text-blue-600 font-semibold text-xs mt-0.5">Clinical Consultation</Text>
                      </View>
                      <View className={`px-4 py-1.5 rounded-full ${
                        appointment.status?.trim().toLowerCase() === 'approved' ? 'bg-emerald-100/80' : 'bg-amber-100/80'
                      }`}>
                        <Text className={`text-xs font-extrabold ${
                          appointment.status?.trim().toLowerCase() === 'approved' ? 'text-emerald-700' : 'text-amber-700'
                        }`}>
                          {appointment.status?.trim().toUpperCase() || 'UNKNOWN'}
                        </Text>
                      </View>
                    </View>

                    <View className="flex-row justify-between">
                      <View className="flex-row items-center">
                        <MaterialCommunityIcons name="calendar" size={18} color="#2563eb" className="mr-1.5" />
                        <Text className="text-blue-950 font-semibold text-sm">{appointment.date}</Text>
                      </View>
                      <View className="flex-row items-center">
                        <MaterialCommunityIcons name="clock-outline" size={18} color="#2563eb" className="mr-1.5" />
                        <Text className="text-blue-950 font-semibold text-sm">{appointment.time}</Text>
                      </View>
                    </View>
                  </View>
                ))
              ) : (
                <View className="bg-white p-5 rounded-3xl shadow-sm border border-blue-100/50 mb-6">
                  <Text className="text-blue-950 font-semibold text-sm">No appointment found.</Text>
                </View>
              )}

              <Text className="text-xs font-bold text-blue-900/50 tracking-widest uppercase mb-2 pl-1">Past Records ({patientHistory.length})</Text>
              <View className="bg-white rounded-3xl shadow-sm border border-blue-100/50 overflow-hidden mb-8">
                {patientHistory.map(record => (
                  <View key={record.id} className="flex-row items-center p-5 border-b border-blue-50 last:border-b-0">
                    <View className="bg-blue-50 p-2.5 rounded-full mr-4">
                      <MaterialCommunityIcons name="history" size={20} color="#1e3a8a" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-bold text-blue-950 text-sm">{record.service}</Text>
                      {!!record.findings && (
                        <Text className="text-xs text-blue-600/70 font-semibold mt-0.5">{record.findings}</Text>
                      )}
                      {!!record.remarks && (
                        <Text className="text-xs text-blue-600/70 font-semibold mt-0.5">{record.remarks}</Text>
                      )}
                    </View>
                    <Text className="text-xs font-extrabold text-blue-900/60 ml-2">{record.date}</Text>
                  </View>
                ))}
                {patientHistory.length === 0 && (
                  <Text className="p-5 text-center text-sm font-semibold text-blue-900/60">
                    No visit history found.
                  </Text>
                )}
              </View>
            </View>
          ) : (
            <View className="bg-red-50 p-6 rounded-3xl border border-red-100 items-center justify-center py-8">
              <MaterialCommunityIcons name="alert-circle-outline" size={48} color="#ef4444" className="mb-2" />
              <Text className="font-extrabold text-red-950 text-lg">Unable to Verify Status</Text>
              <Text className="text-red-700 text-center text-sm mt-1.5 px-4 leading-relaxed font-semibold">
                {lookupError || 'Check your Patient ID or date of birth, or contact the health center for help.'}
              </Text>
            </View>
          )
        )}
      </ScrollView>
    </View>
  );
}