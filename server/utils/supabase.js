import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

let supabaseAdminInternal = null;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  // eslint-disable-next-line no-console
  console.warn('[supabase] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY; Supabase features disabled');
} else {
  supabaseAdminInternal = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}

export const supabaseAdmin = supabaseAdminInternal;

export function serviceJwtClaims() {
  // Claims injected by PostgREST when using service key are not customizable here,
  // but we can pass a custom header if using the REST API directly. For @supabase-js,
  // we rely on service role bypassing RLS; to still enforce policies where needed,
  // use select with filters and server-side checks.
  return { is_service: true };
}


