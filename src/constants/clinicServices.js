export const CLINIC_SERVICES = [
  {
    id: 'general-consult',
    name: 'General Consultation',
    icon: 'stethoscope',
    color: '#1e3a8a',
    bgColor: 'bg-blue-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Municipal Doctor & Nurses',
    bookings: {
      2026: {
        6: { 6: 10, 13: 8, 20: 10, 27: 4 },
        7: { 3: 5, 10: 9 }
      }
    }
  },
  {
    id: 'dental-care',
    name: 'Dental Care',
    icon: 'tooth-outline',
    color: '#0f766e',
    bgColor: 'bg-teal-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Dental Nurse / Dentist',
    bookings: {
      2026: {
        6: { 7: 6, 14: 10, 21: 3, 28: 9 },
        7: { 4: 2, 11: 10 }
      }
    }
  },
  {
    id: 'child-nutrition',
    name: 'Child Nutrition',
    icon: 'food-apple-outline',
    color: '#f59e0b',
    bgColor: 'bg-amber-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Nutrition Officer',
    bookings: {
      2026: {
        6: { 1: 8, 8: 10, 15: 10, 22: 4, 29: 7 },
        7: { 5: 3, 12: 10 }
      }
    }
  },
  {
    id: 'adult-immunization',
    name: 'Adult Immunization',
    icon: 'shield-check-outline',
    color: '#2563eb',
    bgColor: 'bg-blue-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Health Worker & Nurse',
    bookings: {
      2026: {
        6: { 2: 9, 9: 10, 16: 6, 23: 10, 30: 2 },
        7: { 6: 5, 13: 10 }
      }
    }
  },
  {
    id: 'postpartum',
    name: 'Postpartum',
    icon: 'mother-heart',
    color: '#db2777',
    bgColor: 'bg-pink-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Midwife / Nurse',
    bookings: {
      2026: {
        6: { 3: 10, 10: 10, 17: 9, 24: 10, 31: 5 },
        7: { 7: 2, 14: 10 }
      }
    }
  },
  {
    id: 'child-immunization',
    name: 'Child Immunization',
    icon: 'baby-face-outline',
    color: '#0284c7',
    bgColor: 'bg-sky-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Barangay Health Workers',
    bookings: {
      2026: {
        6: { 1: 8, 8: 10, 15: 10, 22: 4, 29: 7 },
        7: { 5: 3, 12: 10 }
      }
    }
  },
  {
    id: 'firecracker-injury',
    name: 'Firecracker Injury',
    icon: 'alert-circle-outline',
    color: '#dc2626',
    bgColor: 'bg-red-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Emergency Medical Team',
    bookings: {
      2026: {
        6: { 2: 9, 9: 10, 16: 6, 23: 10, 30: 2 },
        7: { 6: 5, 13: 10 }
      }
    }
  },
  {
    id: 'covid',
    name: 'Covid',
    icon: 'virus-outline',
    color: '#10b981',
    bgColor: 'bg-emerald-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Health Screening Team',
    bookings: {
      2026: {
        6: { 6: 10, 13: 8, 20: 10, 27: 4 },
        7: { 3: 5, 10: 9 }
      }
    }
  },
  {
    id: 'prenatal',
    name: 'Prenatal',
    icon: 'mother-heart',
    color: '#db2777',
    bgColor: 'bg-pink-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Barangay Midwife',
    bookings: {
      2026: {
        6: { 7: 6, 14: 10, 21: 3, 28: 9 },
        7: { 4: 2, 11: 10 }
      }
    }
  },
  {
    id: 'child-care',
    name: 'Child Care',
    icon: 'baby-face-outline',
    color: '#0284c7',
    bgColor: 'bg-sky-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Barangay Health Workers',
    bookings: {
      2026: {
        6: { 1: 8, 8: 10, 15: 10, 22: 4, 29: 7 },
        7: { 5: 3, 12: 10 }
      }
    }
  },
  {
    id: 'injury',
    name: 'Injury',
    icon: 'medical-bag',
    color: '#f97316',
    bgColor: 'bg-orange-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Emergency Care Team',
    bookings: {
      2026: {
        6: { 3: 10, 10: 10, 17: 9, 24: 10, 31: 5 },
        7: { 7: 2, 14: 10 }
      }
    }
  },
  {
    id: 'family-planning',
    name: 'Family Planning',
    icon: 'family-tree',
    color: '#7c3aed',
    bgColor: 'bg-violet-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Family Planning Nurse',
    bookings: {
      2026: {
        6: { 6: 10, 13: 8, 20: 10, 27: 4 },
        7: { 3: 5, 10: 9 }
      }
    }
  },
  {
    id: 'tuberculosis',
    name: 'Tuberculosis',
    icon: 'lungs',
    color: '#0891b2',
    bgColor: 'bg-cyan-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'TB Nurse / Clinic Team',
    bookings: {
      2026: {
        6: { 2: 9, 9: 10, 16: 6, 23: 10, 30: 2 },
        7: { 6: 5, 13: 10 }
      }
    }
  },
  {
    id: 'sick-children',
    name: 'Sick Children',
    icon: 'heart-pulse',
    color: '#14b8a6',
    bgColor: 'bg-teal-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Pediatric Nurse',
    bookings: {
      2026: {
        6: { 1: 8, 8: 10, 15: 10, 22: 4, 29: 7 },
        7: { 5: 3, 12: 10 }
      }
    }
  },
  {
    id: 'animal-bite',
    name: 'Animal Bite',
    icon: 'paw-outline',
    color: '#a16207',
    bgColor: 'bg-yellow-50',
    schedule: 'Monday to Friday',
    timeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
    availableDays: [1, 2, 3, 4, 5],
    maxSlotsPerDay: 10,
    attendedBy: 'Clinic Nurse / Referral Team',
    bookings: {
      2026: {
        6: { 3: 10, 10: 10, 17: 9, 24: 10, 31: 5 },
        7: { 7: 2, 14: 10 }
      }
    }
  }
];