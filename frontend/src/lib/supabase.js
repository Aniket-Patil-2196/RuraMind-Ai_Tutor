import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

let supabase;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn("Missing Supabase credentials in .env. Authentication will not work.");
  supabase = createClient('http://localhost', 'dummy');
} else {
  supabase = createClient(supabaseUrl, supabaseAnonKey);
}

export { supabase }
