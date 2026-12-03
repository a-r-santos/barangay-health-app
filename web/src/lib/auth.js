import { supabase } from './supabase.js';

const staffEmail = import.meta.env.VITE_SUPABASE_STAFF_EMAIL;

export async function signInStaff(username, password) {
  if (!staffEmail) {
    throw new Error('Set VITE_SUPABASE_STAFF_EMAIL in web/.env.local to the staff Auth user email.');
  }
  if (username.trim().toLowerCase() !== 'admin') {
    throw new Error('Invalid username or password.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: staffEmail,
    password,
  });
  if (error) throw error;

  const { data: isStaff, error: authorizationError } = await supabase.rpc('is_clinic_staff');
  if (authorizationError || !isStaff) {
    await supabase.auth.signOut();
    if (authorizationError) throw authorizationError;
    throw new Error('This account is not authorized for the staff dashboard.');
  }

  return data.session;
}

export async function signOutStaff() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
