import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Load .env.local tự động
try {
  const envFile = readFileSync(resolve(process.cwd(), '.env.local'), 'utf-8')
  for (const line of envFile.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex === -1) continue
    const key = trimmed.slice(0, eqIndex).trim()
    const value = trimmed.slice(eqIndex + 1).trim()
    if (key && !process.env[key]) {
      process.env[key] = value
    }
  }
} catch {
  console.log('No .env.local found, using existing env vars')
}

function required(name) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing env: ${name}`)
  return value
}

async function ensureUser({ admin, email, password, role, fullName, isPremium }) {
  console.log(`\nProcessing: ${email} (${role})`)

  // Check if user exists in auth
  const { data: { users }, error: listError } = await admin.auth.admin.listUsers()
  if (listError) throw listError

  let userId = users.find(u => u.email === email)?.id

  if (!userId) {
    console.log(`  Creating auth user...`)
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { role, full_name: fullName },
    })
    if (error) throw error
    userId = data.user.id
    console.log(`  Auth user created: ${userId}`)
  } else {
    console.log(`  Auth user exists: ${userId}`)
    // Update password
    await admin.auth.admin.updateUserById(userId, { password })
  }

  // Upsert profile
  const { error: profileError } = await admin
    .from('profiles')
    .upsert({
      id: userId,
      email,
      role,
      full_name: fullName || null,
      is_premium: !!isPremium,
      account_status: 'active',
    }, { onConflict: 'id' })

  if (profileError) throw profileError
  console.log(`  Profile upserted with role: ${role}`)

  return userId
}

async function main() {
  const supabaseUrl = required('NEXT_PUBLIC_SUPABASE_URL')
  const serviceRole = required('SUPABASE_SERVICE_ROLE_KEY')

  const admin = createClient(supabaseUrl, serviceRole, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Admin
  const adminId = await ensureUser({
    admin,
    email: process.env.BOOTSTRAP_ADMIN_EMAIL || 'admin@local.dev',
    password: required('BOOTSTRAP_ADMIN_PASSWORD'),
    role: 'admin',
    fullName: process.env.BOOTSTRAP_ADMIN_NAME || 'Admin',
    isPremium: true,
  })

  // Default user
  const userId = await ensureUser({
    admin,
    email: process.env.BOOTSTRAP_USER_EMAIL || 'user@local.dev',
    password: required('BOOTSTRAP_USER_PASSWORD'),
    role: 'student',
    fullName: process.env.BOOTSTRAP_USER_NAME || 'Hoc vien',
    isPremium: false,
  })

  console.log('\n Bootstrap completed!')
  console.log(`   Admin : ${process.env.BOOTSTRAP_ADMIN_EMAIL || 'admin@local.dev'} / ${process.env.BOOTSTRAP_ADMIN_PASSWORD}`)
  console.log(`   User  : ${process.env.BOOTSTRAP_USER_EMAIL || 'user@local.dev'} / ${process.env.BOOTSTRAP_USER_PASSWORD}`)
}

main().catch((err) => {
  console.error('\n Bootstrap failed:', err.message)
  process.exit(1)
})