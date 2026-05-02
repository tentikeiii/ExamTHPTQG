import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ExamUI } from '@/components/exam-ui'
import type { Test, Question } from '@/lib/types'

interface ExamPageProps {
  params: Promise<{ testId: string }>
}

export default async function ExamPage({ params }: ExamPageProps) {
  const { testId } = await params
  const supabase = await createClient()

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/auth/login')
  }

  // Fetch test
  const { data: test, error: testError } = await supabase
    .from('tests')
    .select('*')
    .eq('id', testId)
    .single()

  if (testError || !test) {
    redirect('/dashboard')
  }

  // Fetch questions
  const { data: questions, error: questionsError } = await supabase
    .from('questions')
    .select('*')
    .in('id', test.question_ids || [])

  if (questionsError) {
    redirect('/dashboard')
  }

  // Check if user already attempted this test
  const { data: existingAttempt } = await supabase
    .from('attempts')
    .select('id')
    .eq('user_id', user.id)
    .eq('test_id', testId)
    .single()

  if (existingAttempt) {
    redirect('/dashboard')
  }

  return (
    <ExamUI
      test={test as Test}
      questions={questions as Question[]}
    />
  )
}
