# Barangay Health Center Web Portal

## Supabase setup

The web dashboard reads and writes patients, appointments, visit history, services, and schedules through Supabase. Patient and staff tables are restricted to staff accounts with a matching `staff_profiles` row. The login form still uses the `admin` username, but the password is verified by Supabase Auth.

1. In the Supabase SQL Editor, run [`../supabase/migrations/20261204000100_secure_patient_data.sql`](../supabase/migrations/20261204000100_secure_patient_data.sql), [`../supabase/migrations/20261204000200_mobile_appointment_status_records.sql`](../supabase/migrations/20261204000200_mobile_appointment_status_records.sql), [`../supabase/migrations/20261204000300_mobile_all_appointments_and_visit_history.sql`](../supabase/migrations/20261204000300_mobile_all_appointments_and_visit_history.sql), [`../supabase/migrations/20261204000400_fix_booking_appointment_time_type.sql`](../supabase/migrations/20261204000400_fix_booking_appointment_time_type.sql), [`../supabase/migrations/20261204000500_mobile_month_slot_availability.sql`](../supabase/migrations/20261204000500_mobile_month_slot_availability.sql), and [`../supabase/migrations/20261204000600_enable_realtime_tables.sql`](../supabase/migrations/20261204000600_enable_realtime_tables.sql).
2. In **Authentication → Users**, create the staff account using a unique email address and a strong password. Do not reuse the former demo password.
3. Copy that Auth user's UUID, then add its staff profile in the SQL Editor:

   ```sql
   insert into public.staff_profiles (user_id, role)
   values ('AUTH_USER_UUID', 'admin')
   on conflict (user_id) do update set role = excluded.role;
   ```

4. Add the account email to `web/.env.local`:

   ```env
   VITE_SUPABASE_STAFF_EMAIL=your-staff-email@example.com
   ```

   Keep the existing Supabase URL and publishable key there. Restart the Vite server after editing the file.
5. Confirm the patients, appointments, and patient-history rows have been seeded in Supabase. The application no longer falls back to local mock records.

The mobile booking and appointment-status lookup ask for both Patient ID and date of birth. Supabase validates those values and returns all appointment rows in Appointment Status and separate visit-history rows in Past Records; the mobile app cannot directly read the staff-only patient tables. Staff web screens subscribe to authorized database changes. Mobile booking listens for public service/schedule changes and refreshes slot availability every 15 seconds because appointment rows are staff-only. Run the realtime-publication migration to enable table events; patient data continues to be protected by row-level security.
