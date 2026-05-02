import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { PracticeInterface } from '@/components/practice-interface'
import type { Subject } from '@/lib/types'

interface PracticeTopicPageProps {
  params: Promise<{ subject: string; topic: string }>
}

export default async function PracticeTopicPage({ params }: PracticeTopicPageProps) {
  const { subject, topic } = await params
  const decodedTopic = decodeURIComponent(topic)
  const validSubjects: Subject[] = ['math', 'physics', 'chemistry']

  if (!validSubjects.includes(subject as Subject)) {
    notFound()
  }

  const supabase = await createClient()

  const { data: questions } = await supabase
    .from('questions')
    .select('*')
    .eq('subject', subject)
    .eq('topic', decodedTopic)
    .order('created_at', { ascending: true })

  if (!questions || questions.length === 0) {
    notFound()
  }

  return (
    <PracticeInterface 
      questions={questions} 
      subject={subject as Subject}
      topic={decodedTopic}
    />
  )
}
