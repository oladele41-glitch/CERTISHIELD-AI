import { createClient } from '@supabase/supabase-js';

// Publishable key: intended for browser use. Database access is restricted by RLS.
const supabaseUrl = 'https://vsfjyeylebjtgvrmmohj.supabase.co';
const supabasePublishableKey = 'sb_publishable_24jmmWwnCLOdqX8Q5nxDyw_G1_wWsH2';

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
