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

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const title = String(body.title || '').trim()
    const subject = String(body.subject || '')
    const topic = String(body.topic || '').trim() || 'Đề thi PDF'
    const url = String(body.url || '').trim()

    if (!title || !url) {
      return NextResponse.json({ error: 'Thiếu tiêu đề hoặc URL file.' }, { status: 400 })
    }
    if (!['math', 'physics', 'chemistry'].includes(subject)) {
      return NextResponse.json({ error: 'Môn học không hợp lệ.' }, { status: 400 })
    }

    const admin = createAdminClient()
    const { error } = await admin.from('materials').insert({
      title,
      subject,
      topic,
      type: 'pdf',
      category: 'exam_practice',
      description: 'Đề thi dạng PDF do admin upload',
      url,
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unexpected error' },
      { status: 500 },
    )
  }
}
