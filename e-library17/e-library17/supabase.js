import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = 'https://voxbiswnebtskapgpgvt.supabase.co';
const supabaseAnonKey = 'sb_publishable_IdMMg8oAQW035fuj1auu7g_yQf0jM_b';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

export { supabase };
