import { useEffect, useState } from 'react';
import logo from '../../../assets/logo.png';
import { 
  Users, 
  Calendar, 
  LogOut,
  Sliders,
  Loader2,
  X
} from 'lucide-react';
import { supabase } from '../lib/supabase.js';

// Imports: Separated Pages
import AppointmentsPage from './AppointmentsPage';
import PatientsPage from './PatientsPage';
import SchedulesPage from './SchedulesPage';
import { fetchClinicAppointments, fetchStaffIdentity, updateAppointmentStatus } from '../lib/records.js';

export default function StaffDashboard({ onLogout }) {
  const [appointments, setAppointments] = useState([]);
  const [isLoadingAppointments, setIsLoadingAppointments] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState('');
  const [staffIdentity, setStaffIdentity] = useState({ name: 'Staff Account', role: 'Staff' });
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('appointments');
  
  // Logout Animation States
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showLogoutToast, setShowLogoutToast] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let refreshTimeout;
    const loadAppointments = async () => {
      try {
        const records = await fetchClinicAppointments();
        if (isMounted) {
          setAppointments(records);
          setAppointmentsError('');
        }
      } catch (error) {
        console.error('Unable to load clinic appointments from Supabase:', error);
        if (isMounted) setAppointmentsError('Unable to load appointments. Check your connection and try again.');
      } finally {
        if (isMounted) setIsLoadingAppointments(false);
      }
    };

    const scheduleRefresh = () => {
      window.clearTimeout(refreshTimeout);
      refreshTimeout = window.setTimeout(loadAppointments, 150);
    };

    loadAppointments();
    const channel = supabase
      .channel('staff-dashboard-appointments')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, scheduleRefresh)
      .subscribe(status => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.error(`Appointment realtime subscription failed: ${status}`);
        }
      });

    return () => {
      isMounted = false;
      window.clearTimeout(refreshTimeout);
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    fetchStaffIdentity()
      .then(identity => {
        if (isMounted) setStaffIdentity(identity);
      })
      .catch(error => {
        console.error('Unable to load staff profile details:', error);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleStatusChange = async (id, newStatus) => {
    await updateAppointmentStatus(id, newStatus);
    setAppointments(prev => prev.map(app => app.id === id ? { ...app, status: newStatus } : app));
  };

  const handlePatientDeleted = (patientId) => {
    setAppointments(prev => prev.filter(appointment => appointment.patientId !== patientId));
  };

  // Secure Logout Handler with Simulated Buffer
  const handleLogoutClick = () => {
    setIsLoggingOut(true);
    setShowLogoutToast(true);

    onLogout().catch(error => {
      console.error('Unable to terminate the staff session:', error);
      setIsLoggingOut(false);
      setShowLogoutToast(false);
    });
  };

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans antialiased w-full overflow-hidden relative">
      
      {/* --- SESSION TERMINATION TOAST --- */}
      {showLogoutToast && (
        <div className="fixed top-8 right-8 z-50 flex items-center gap-5 px-6 py-5 rounded-3xl shadow-2xl border border-amber-400 text-amber-950 bg-amber-50 shadow-amber-100 animate-in fade-in slide-in-from-top-6 duration-300 w-full max-w-lg backdrop-blur-lg">
          <Loader2 className="text-amber-600 shrink-0 animate-spin" size={32} />
          <div className="flex-1">
            <h4 className="font-black text-xs uppercase tracking-widest opacity-85">
              Security Notice
            </h4>
            <p className="text-sm font-bold mt-1.5 leading-relaxed">
              Terminating secure session. Wiping admin tokens and signing out...
            </p>
          </div>
          <button 
            type="button"
            onClick={() => setShowLogoutToast(false)} 
            className="text-amber-700 hover:text-amber-950 transition ml-2 p-1 hover:bg-white/50 rounded-lg cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>
      )}

      {/* 1. Sidebar Navigation */}
      <aside className="w-64 bg-blue-950 text-white flex flex-col justify-between border-r border-blue-900 shrink-0">
        <div>
          <div className="px-2 pt-2 pb-4 border-b border-blue-900 flex items-center justify-start gap-x-2">
            <img
              src={logo}
              alt="BHC Portal logo"
              className="h-[110px] w-[110px] object-contain shrink-0"
            />
            <div className="text-left leading-tight">
              <h1 className="font-black text-sm tracking-wide uppercase">BHC Portal</h1>
              <span className="text-[10px] text-blue-300 font-bold uppercase tracking-widest">Admin Desk</span>
            </div>
          </div>

          <nav className="p-4 space-y-1">
            <button 
              disabled={isLoggingOut}
              onClick={() => setActiveTab('appointments')}
              className={`w-full flex items-center gap-x-3 px-4 py-3 rounded-xl text-sm font-bold transition disabled:opacity-55 ${
                activeTab === 'appointments' ? 'bg-blue-900 text-white' : 'text-blue-200 hover:bg-blue-900/40'
              }`}
            >
              <Calendar size={18} />
              Appointments
            </button>
            <button 
              disabled={isLoggingOut}
              onClick={() => setActiveTab('patients')}
              className={`w-full flex items-center gap-x-3 px-4 py-3 rounded-xl text-sm font-bold transition disabled:opacity-55 ${
                activeTab === 'patients' ? 'bg-blue-900 text-white' : 'text-blue-200 hover:bg-blue-900/40'
              }`}
            >
              <Users size={18} />
              Patient Records
            </button>
            <button 
              disabled={isLoggingOut}
              onClick={() => setActiveTab('services')}
              className={`w-full flex items-center gap-x-3 px-4 py-3 rounded-xl text-sm font-bold transition disabled:opacity-55 ${
                activeTab === 'services' ? 'bg-blue-900 text-white' : 'text-blue-200 hover:bg-blue-900/40'
              }`}
            >
              <Sliders size={18} />
              Manage Schedules
            </button>
          </nav>
        </div>

        <div className="p-4 border-t border-blue-900 space-y-1">
          <button 
            onClick={handleLogoutClick}
            disabled={isLoggingOut}
            className="w-full flex items-center gap-x-3 px-4 py-3 rounded-xl text-sm font-bold text-red-300 hover:bg-red-950/40 transition cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
          >
            {isLoggingOut ? (
              <Loader2 size={18} className="animate-spin text-red-400" />
            ) : (
              <LogOut size={18} />
            )}
            {isLoggingOut ? 'Signing Out...' : 'Log Out'}
          </button>
        </div>
      </aside>

      {/* 2. Main Content Frame */}
      <main className="flex-1 flex flex-col overflow-hidden">
        
        {/* Top Header Bar */}
        <header className="bg-white border-b border-slate-200 h-16 px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-x-2">
            <h2 className="text-lg font-black text-slate-900">Health Center Desk</h2>
            <span className="bg-blue-50 text-blue-800 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border border-blue-100">
              Active Session
            </span>
          </div>
          
          <div className="flex items-center gap-x-4">
            <div className="text-right">
              <p className="text-sm font-bold text-slate-955">{staffIdentity.name}</p>
              <p className="text-[10px] text-slate-500 font-semibold uppercase">{staffIdentity.role}</p>
            </div>
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center border border-blue-200">
              <span className="text-blue-900 font-extrabold text-sm">
                {staffIdentity.name.slice(0, 2).toUpperCase()}
              </span>
            </div>
          </div>
        </header>

        {/* Dynamic Workspace Container */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          
          {activeTab === 'appointments' && (
            <AppointmentsPage
              appointments={appointments}
              isLoading={isLoadingAppointments}
              loadError={appointmentsError}
              searchTerm={searchTerm} 
              setSearchTerm={setSearchTerm} 
              onStatusChange={handleStatusChange} 
            />
          )}

          {activeTab === 'patients' && (
            <PatientsPage appointments={appointments} onPatientDeleted={handlePatientDeleted} />
          )}

          {activeTab === 'services' && (
            <SchedulesPage />
          )}

        </div>
      </main>
    </div>
  );
}