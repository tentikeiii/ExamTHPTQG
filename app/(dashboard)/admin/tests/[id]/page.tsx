import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { TestForm } from '@/components/test-form'

interface EditTestPageProps {
  params: Promise<{ id: string }>
}

export default async function EditTestPage({ params }: EditTestPageProps) {
  const { id } = await params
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

  const { data: test } = await supabase
    .from('tests')
    .select('*')
    .eq('id', id)
    .single()

  if (!test) {
    notFound()
  }

  const { data: questions } = await supabase
    .from('questions')
    .select('*')
    .order('subject', { ascending: true })

  return <TestForm test={test} questions={questions || []} />
}
