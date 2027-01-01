import { createClient } from '@supabase/supabase-js'
// Public browser configuration. Database permissions are enforced by Postgres.
export const client = createClient(
  'https://yyscfaklrlylxpwcvmid.supabase.co',
  'sb_publishable_iV-ilo5edPYGPYLAcR4Srg_NTelhHJW'
)
