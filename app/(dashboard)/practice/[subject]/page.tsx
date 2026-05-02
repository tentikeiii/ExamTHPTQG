import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { ArrowLeft, BookOpen, FileText } from 'lucide-react'
import type { Subject } from '@/lib/types'

interface PracticeSubjectPageProps {
  params: Promise<{ subject: string }>
}

const subjectLabels: Record<string, string> = {
  math: 'Toán học',
  physics: 'Vật lý',
  chemistry: 'Hóa học',
}

const subjectColors: Record<string, { bg: string; text: string }> = {
  math: { bg: 'bg-blue-500/10', text: 'text-blue-600' },
  physics: { bg: 'bg-green-500/10', text: 'text-green-600' },
  chemistry: { bg: 'bg-orange-500/10', text: 'text-orange-600' },
}

export default async function PracticeSubjectPage({ params }: PracticeSubjectPageProps) {
  const { subject } = await params
  const validSubjects: Subject[] = ['math', 'physics', 'chemistry']

  if (!validSubjects.includes(subject as Subject)) {
    notFound()
  }

  const supabase = await createClient()

  // Get all topics for this subject
  const { data: questions } = await supabase
    .from('questions')
    .select('topic')
    .eq('subject', subject)

  // Count questions per topic
  const topicCounts: Record<string, number> = {}
  questions?.forEach((q) => {
    topicCounts[q.topic] = (topicCounts[q.topic] || 0) + 1
  })

  const topics = Object.entries(topicCounts).sort((a, b) => b[1] - a[1])
  const colors = subjectColors[subject]

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/practice">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {subjectLabels[subject]}
          </h1>
          <p className="text-muted-foreground">
            Chọn chủ đề để luyện tập
          </p>
        </div>
      </div>

      {topics.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {topics.map(([topic, count]) => (
            <Card key={topic} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className={`p-2 w-fit rounded-lg ${colors.bg}`}>
                  <BookOpen className={`h-5 w-5 ${colors.text}`} />
                </div>
                <CardTitle className="mt-2">{topic}</CardTitle>
                <CardDescription>{count} câu hỏi</CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" asChild>
                  <Link href={`/practice/${subject}/${encodeURIComponent(topic)}`}>
                    Bắt đầu luyện tập
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-12 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-muted rounded-full">
              <FileText className="h-8 w-8 text-muted-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Chưa có câu hỏi</h3>
              <p className="text-muted-foreground">
                Chưa có câu hỏi nào cho môn học này
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
