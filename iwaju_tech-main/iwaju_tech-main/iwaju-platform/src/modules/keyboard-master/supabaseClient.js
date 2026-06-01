import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_KEYBOARD_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_KEYBOARD_SUPABASE_ANON_KEY;

export const keyboardSupabase = createClient(supabaseUrl, supabaseKey);

export default keyboardSupabase;
