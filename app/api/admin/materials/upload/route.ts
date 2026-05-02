import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const BUCKET = 'materials'

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_')
}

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
    const formData = await request.formData()
    const file = formData.get('file')
    const year = String(formData.get('year') || new Date().getFullYear())

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Thiếu file upload.' }, { status: 400 })
    }

    const admin = createAdminClient()
    const { data: existingBucket } = await admin.storage.getBucket(BUCKET)
    if (!existingBucket) {
      const { error: createBucketError } = await admin.storage.createBucket(BUCKET, {
        public: true,
        fileSizeLimit: 50 * 1024 * 1024,
      })
      if (createBucketError && !createBucketError.message.toLowerCase().includes('already exists')) {
        return NextResponse.json({ error: createBucketError.message }, { status: 400 })
      }
    }

    const ext = file.name.includes('.') ? file.name.split('.').pop() : 'bin'
    const safeName = sanitizeFileName(file.name.replace(/\.[^/.]+$/, ''))
    const objectPath = `${year}/${Date.now()}-${safeName}.${ext}`

    const { error: uploadError } = await admin.storage.from(BUCKET).upload(objectPath, file, {
      upsert: false,
      contentType: file.type || undefined,
    })
    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 400 })
    }

    const { data: publicData } = admin.storage.from(BUCKET).getPublicUrl(objectPath)
    return NextResponse.json({ url: publicData.publicUrl, path: objectPath })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unexpected upload error' },
      { status: 500 },
    )
  }
}
