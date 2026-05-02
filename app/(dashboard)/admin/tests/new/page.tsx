import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { UnifiedExamCreator } from '@/components/unified-exam-creator'

export default async function NewTestPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user?.id)
    .single()

  if (profile?.role !== 'admin') {
    redirect('/dashboard')
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Tạo đề thi mới</h1>
        <p className="text-muted-foreground mt-2">
          Tạo đề thi bằng cách nhập thủ công hoặc upload file PDF/Word.
        </p>
      </div>
      <UnifiedExamCreator />
    </div>
  )
}

