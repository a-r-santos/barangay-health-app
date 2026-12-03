import React from 'react';
import { Text, View, TouchableOpacity, ScrollView, StatusBar, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function HelpDeskScreen({ onGoBack }) {
  const insets = useSafeAreaInsets();
  const scheduleCards = [
    {
      day: 'Monday to Friday',
      service: 'General Consultation',
      description: 'All standard checkups and health programs.',
      attendedBy: 'Municipal Doctor & Nurses',
      icon: 'stethoscope',
      iconColor: '#1e3a8a',
      bgColor: '#eff6ff',
      border: 'border-blue-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Dental Care',
      description: 'Routine dental consultations and oral health support.',
      attendedBy: 'Dental Nurse / Dentist',
      icon: 'tooth-outline',
      iconColor: '#0f766e',
      bgColor: '#f0fdfa',
      border: 'border-teal-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Child Nutrition',
      description: 'Growth monitoring and nutrition guidance for children.',
      attendedBy: 'Nutrition Officer',
      icon: 'food-apple-outline',
      iconColor: '#f59e0b',
      bgColor: '#fffbeb',
      border: 'border-amber-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Adult Immunization',
      description: 'Vaccination support and adult immunization services.',
      attendedBy: 'Health Worker & Nurse',
      icon: 'shield-check-outline',
      iconColor: '#2563eb',
      bgColor: '#eff6ff',
      border: 'border-blue-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Postpartum',
      description: 'Maternal recovery, follow-up, and postnatal support.',
      attendedBy: 'Midwife / Nurse',
      icon: 'mother-heart',
      iconColor: '#db2777',
      bgColor: '#fdf2f8',
      border: 'border-pink-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Child Immunization',
      description: 'Vaccination visits and immunization tracking for children.',
      attendedBy: 'Barangay Health Workers',
      icon: 'baby-face-outline',
      iconColor: '#0284c7',
      bgColor: '#f0f9ff',
      border: 'border-sky-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Firecracker Injury',
      description: 'Emergency wound care and injury assessment support.',
      attendedBy: 'Emergency Medical Team',
      icon: 'alert-circle-outline',
      iconColor: '#dc2626',
      bgColor: '#fef2f2',
      border: 'border-red-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Covid',
      description: 'Monitoring, screening, and health checks for Covid concerns.',
      attendedBy: 'Health Screening Team',
      icon: 'virus-outline',
      iconColor: '#10b981',
      bgColor: '#ecfdf5',
      border: 'border-emerald-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Prenatal',
      description: 'Prenatal checkups, vitamins, and maternal health guidance.',
      attendedBy: 'Barangay Midwife',
      icon: 'mother-heart',
      iconColor: '#db2777',
      bgColor: '#fdf2f8',
      border: 'border-pink-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Child Care',
      description: 'Routine pediatric consultations and wellness checkups.',
      attendedBy: 'Barangay Health Workers',
      icon: 'baby-face-outline',
      iconColor: '#0284c7',
      bgColor: '#f0f9ff',
      border: 'border-sky-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Injury',
      description: 'Emergency assessment and treatment for acute injuries.',
      attendedBy: 'Emergency Care Team',
      icon: 'medical-bag',
      iconColor: '#f97316',
      bgColor: '#fff7ed',
      border: 'border-orange-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Family Planning',
      description: 'Counseling, reproductive health, and family planning support.',
      attendedBy: 'Family Planning Nurse',
      icon: 'family-tree',
      iconColor: '#7c3aed',
      bgColor: '#f5f3ff',
      border: 'border-violet-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Tuberculosis',
      description: 'TB screening, referrals, and follow-up health support.',
      attendedBy: 'TB Nurse / Clinic Team',
      icon: 'lungs',
      iconColor: '#0891b2',
      bgColor: '#ecfeff',
      border: 'border-cyan-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Sick Children',
      description: 'Consultations for pediatric illness and early care.',
      attendedBy: 'Pediatric Nurse',
      icon: 'heart-pulse',
      iconColor: '#14b8a6',
      bgColor: '#f0fdfa',
      border: 'border-teal-50'
    },
    {
      day: 'Monday to Friday',
      service: 'Animal Bite',
      description: 'Assessment and follow-up for animal bite incidents and rabies concerns.',
      attendedBy: 'Clinic Nurse / Referral Team',
      icon: 'paw-outline',
      iconColor: '#a16207',
      bgColor: '#fefce8',
      border: 'border-yellow-50'
    }
  ];

  // Dynamically calculate status bar height for iOS & Android
  const statusBarHeight = Platform.OS === 'android' 
    ? (StatusBar.currentHeight || 0) 
    : insets.top;

  return (
    <View 
      className="flex-1 bg-blue-50/50"
      style={{ paddingBottom: insets.bottom }}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      {/* Header with adjusted spacing below the status bar */}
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

        <View className="bg-white rounded-3xl shadow-sm border border-blue-100/50 overflow-hidden mb-8">
          {scheduleCards.map((card, index) => (
            <View key={`${card.service}-${index}`} className={`flex-row items-start p-5 ${index < scheduleCards.length - 1 ? `border-b ${card.border}` : ''}`}>
              <View className="p-2.5 rounded-xl mr-4 mt-0.5" style={{ backgroundColor: card.bgColor }}>
                <MaterialCommunityIcons name={card.icon} size={22} color={card.iconColor} />
              </View>
              <View className="flex-1">
                <Text className="font-extrabold text-blue-950 text-base">{card.day}</Text>
                <Text className="text-blue-800 font-semibold text-sm mt-0.5">{card.service}</Text>
                <Text className="text-blue-600/70 text-xs mt-1 leading-relaxed">{card.description}</Text>
                <Text className="text-blue-900 font-bold text-xs mt-2.5">Attended by: {card.attendedBy}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}