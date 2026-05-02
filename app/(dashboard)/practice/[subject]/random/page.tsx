import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { PracticeInterface } from '@/components/practice-interface'
import type { Subject } from '@/lib/types'

interface RandomPracticePageProps {
  params: Promise<{ subject: string }>
}

export default async function RandomPracticePage({ params }: RandomPracticePageProps) {
  const { subject } = await params
  const validSubjects: Subject[] = ['math', 'physics', 'chemistry']

  if (!validSubjects.includes(subject as Subject)) {
    notFound()
  }

  const supabase = await createClient()

  // Get random 10 questions from this subject
  const { data: questions } = await supabase
    .from('questions')
    .select('*')
    .eq('subject', subject)
    .limit(10)

  if (!questions || questions.length === 0) {
    notFound()
  }

  // Shuffle questions
  const shuffled = [...questions].sort(() => Math.random() - 0.5)

  return (
    <PracticeInterface 
      questions={shuffled} 
      subject={subject as Subject}
      topic="Ngẫu nhiên"
      isRandom
    />
  )
}
