const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

let supabase = null;

if (!supabaseUrl || !supabaseAnonKey) {
    console.warn("Warning: Missing Supabase credentials in .env. Auth middleware might not work.");
    supabase = createClient('http://localhost', 'dummy');
} else {
    supabase = createClient(supabaseUrl, supabaseAnonKey);
}

module.exports = { supabase };
