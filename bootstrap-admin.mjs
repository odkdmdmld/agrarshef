// Server-side bootstrap of the single administrator. Run locally: npm run bootstrap-admin
// Uses SUPABASE_SECRET_KEY which must NEVER be shipped to the browser or committed.
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SECRET_KEY
const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
const password = process.env.ADMIN_INITIAL_PASSWORD || ''
if (!url || !key || !email || password.length < 8) {
  console.error('Missing VITE_SUPABASE_URL, SUPABASE_SECRET_KEY, ADMIN_EMAIL or ADMIN_INITIAL_PASSWORD (min 8 chars).')
  process.exit(1)
}
const sb = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })

const { data: existing, error: e0 } = await sb.from('admin_users').select('user_id').limit(1)
if (e0) { console.error('Cannot read admin_users. Did you run the migrations?', e0.message); process.exit(1) }
if (existing && existing.length) { console.log('Administrator already exists. Nothing to do.'); process.exit(0) }

let userId
const list = await sb.auth.admin.listUsers({ page: 1, perPage: 5 })
if (list.error) { console.error(list.error.message); process.exit(1) }
const found = list.data.users.find((u) => u.email === email)
if (found) userId = found.id
else if (list.data.users.length > 0) { console.error('A different auth user already exists. Only one administrator is allowed.'); process.exit(1) }
else {
  const { data, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true })
  if (error) { console.error('createUser failed:', error.message); process.exit(1) }
  userId = data.user.id
}
const { error } = await sb.from('admin_users').insert({ user_id: userId })
if (error) { console.error('Registering administrator failed:', error.message); process.exit(1) }
console.log('Administrator created. Log in at /admin and change the password immediately.')
