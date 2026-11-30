// Drum 90: cross-device sync settings (Supabase).
// Both values are public by design: the database only lets each signed-in person read and write their own row.
// Leave them empty to turn sync off (the app then works on-device only, as before).
// NEVER put the secret / service_role key here.
export const SUPABASE_URL = 'https://tnjduoxybuegjkpigrxk.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_Ppe1tg7yZlvJ7O8kZQ3ZjQ_4JqxaK9a'; // the publishable (anon) key
