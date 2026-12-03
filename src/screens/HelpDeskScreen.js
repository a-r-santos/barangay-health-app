import React, { useCallback, useEffect, useState } from 'react';
import { Text, View, TouchableOpacity, ScrollView, StatusBar, Platform, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fetchClinicServices } from '../lib/services';

export default function HelpDeskScreen({ onGoBack }) {
  const insets = useSafeAreaInsets();
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const loadServices = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      setServices(await fetchClinicServices());
    } catch (error) {
      console.error('Unable to load clinic schedules from Supabase:', error);
      setLoadError('Unable to load the medical schedule. Check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const statusBarHeight = Platform.OS === 'android'
    ? (StatusBar.currentHeight || 0)
    : insets.top;

  return (
    <View
      className="flex-1 bg-blue-50/50"
      style={{ paddingBottom: insets.bottom }}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <View
        className="bg-blue-900 pb-5 px-4 flex-row items-center shadow-md"
        style={{ paddingTop: statusBarHeight + 12 }}
      >
        <TouchableOpacity onPress={onGoBack} className="p-1">
          <MaterialCommunityIcons name="arrow-left" size={24} color="white" />
        </TouchableOpacity>
        <Text className="text-white text-lg font-bold flex-1 text-center mr-7 tracking-wide">
          Help Desk
        </Text>
      </View>

      <ScrollView className="flex-1 px-4 py-6" showsVerticalScrollIndicator={false}>
        <View className="items-center mb-6">
          <Text className="text-xl font-black text-blue-950">Barangay Health Center</Text>
          <Text className="text-blue-600 font-semibold mt-1 text-sm tracking-wide">Medical Schedule</Text>
        </View>

        {isLoading ? (
          <View className="items-center rounded-3xl border border-blue-100 bg-white p-8">
            <ActivityIndicator color="#1e3a8a" />
            <Text className="mt-3 font-semibold text-blue-900">Loading schedule...</Text>
          </View>
        ) : loadError ? (
          <View className="items-center rounded-3xl border border-red-100 bg-white p-6">
            <Text className="text-center font-semibold text-red-700">{loadError}</Text>
            <TouchableOpacity onPress={loadServices} className="mt-4 rounded-xl bg-blue-900 px-6 py-3">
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
              const todayOverride = service.dateOverrides?.[todayKey];
              const startTime = todayOverride?.start_time?.slice(0, 5) || service.startTime;
              const endTime = todayOverride?.end_time?.slice(0, 5) || service.endTime;

              return (
                <View
                  key={service.id}
                  className={`flex-row items-start p-5 ${index < services.length - 1 ? `border-b ${service.border || 'border-blue-50'}` : ''}`}
                >
                  <View
                    className={`${service.bgColor || 'bg-blue-50'} p-2.5 rounded-xl mr-4 mt-0.5`}
                  >
                    <MaterialCommunityIcons
                      name={service.icon || 'medical-bag'}
                      size={22}
                      color={service.color || '#1e3a8a'}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="font-extrabold text-blue-950 text-base">
                      {todayOverride?.is_closed ? 'Closed today' : service.schedule || 'Schedule not set'}
                    </Text>
                    <Text className="text-blue-800 font-semibold text-sm mt-0.5">{service.name}</Text>
                    {service.description ? (
                      <Text className="text-blue-600/70 text-xs mt-1 leading-relaxed">{service.description}</Text>
                    ) : null}
                    {startTime && endTime ? (
                      <Text className="text-blue-700 font-semibold text-xs mt-2">
                        Hours: {startTime} – {endTime}
                      </Text>
                    ) : null}
                    <Text className="text-blue-900 font-bold text-xs mt-2.5">Attended by: {service.attendedBy}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
