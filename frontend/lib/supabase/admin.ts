import { createClient } from '@supabase/supabase-js';

/**
 * Admin Supabase Client
 * 
 * ⚠️ WARNING: This client uses the SERVICE_ROLE_KEY which bypasses Row Level Security (RLS)
 * 
 * ONLY use this:
 * - In server-side code (API routes, server components)
 * - For admin operations that require full database access
 * - For operations that need to bypass RLS policies
 * 
 * NEVER:
 * - Use this in client-side code
 * - Expose the service role key in browser
 * - Commit the service role key to version control
 */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error(
      'Missing Supabase environment variables. ' +
      'Make sure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env.local'
    );
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
