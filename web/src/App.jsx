import { useEffect, useState } from 'react';
import Login from './components/Login';
import StaffDashboard from './pages/Dashboard';
import { supabase } from './lib/supabase';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT' && isMounted) setIsLoggedIn(false);
    });

    supabase.auth.getSession().then(async ({ data, error }) => {
      if (error) {
        console.error('Unable to restore the staff session:', error);
        if (isMounted) setIsCheckingSession(false);
        return;
      }

      if (data.session) {
        const { data: isStaff, error: authorizationError } = await supabase.rpc('is_clinic_staff');
        if (authorizationError) {
          console.error('Unable to verify staff authorization:', authorizationError);
          await supabase.auth.signOut();
        } else if (isStaff && isMounted) {
          setIsLoggedIn(true);
        } else {
          await supabase.auth.signOut();
        }
      }
      if (isMounted) setIsCheckingSession(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setIsLoggedIn(false);
  };

  if (isCheckingSession) return <div className="min-h-screen bg-slate-50" aria-label="Checking staff session" />;
  return (
    <>
      {isLoggedIn ? (
        <StaffDashboard onLogout={handleLogout} />
      ) : (
        <Login onLoginSuccess={() => setIsLoggedIn(true)} />
      )}
    </>
  );
}