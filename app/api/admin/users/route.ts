import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const loginValue = String(body.email || '').trim().toLowerCase()
  const email = loginValue.includes('@') ? loginValue : `${loginValue}@local.dev`
  const password = String(body.password || '')
  const fullName = String(body.full_name || '').trim()
  const role = body.role === 'admin' ? 'admin' : 'student'
  const isPremium = Boolean(body.is_premium)

  if (!email || password.length < 6) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  }

  try {
    const adminClient = createAdminClient()
    let data: Awaited<ReturnType<typeof adminClient.auth.admin.createUser>>['data'] | null = null
    let error: Awaited<ReturnType<typeof adminClient.auth.admin.createUser>>['error'] | null = null

    const firstAttempt = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        role,
      },
    })
    data = firstAttempt.data
    error = firstAttempt.error

    // Retry with minimal payload for projects having fragile auth trigger logic.
    if (error?.message?.toLowerCase().includes('database error creating new user')) {
      const secondAttempt = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      })
      data = secondAttempt.data
      error = secondAttempt.error
    }

    if (error || !data.user) {
      const details = [error?.message, error?.code, error?.status].filter(Boolean).join(' | ')
      const isAuthDbFailure = error?.code === 'unexpected_failure' || error?.status === 500
      return NextResponse.json(
        {
          error: isAuthDbFailure
            ? `Supabase Auth đang lỗi trigger khi tạo user. Hãy chạy SQL fix trong scripts/004_fix_auth_user_trigger.sql. ${details}`.trim()
            : details || 'Không thể tạo user trên Supabase Auth.',
        },
        { status: 400 },
      )
    }

    const { error: profileError } = await adminClient
      .from('profiles')
      .upsert({
        id: data.user.id,
        email,
        role,
        full_name: fullName || null,
        is_premium: isPremium,
        account_status: 'active',
        last_active_at: new Date().toISOString(),
      })
      .select('id')
      .single()

    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 400 })
    }

    return NextResponse.json({ ok: true, id: data.user.id })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unexpected error' },
      { status: 500 },
    )
  }
}
