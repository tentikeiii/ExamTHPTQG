import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Clock, FileText, Eye } from 'lucide-react'
import type { AttemptWithTest } from '@/lib/types'

export default async function HistoryPage() {
  const supabase = await createClient()

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/auth/login')
  }

  // Fetch user's attempts with test info
  const { data: attempts, error } = await supabase
    .from('attempts')
    .select(`
      *,
      test:tests(*)
    `)
    .eq('user_id', user.id)
    .order('completed_at', { ascending: false })

  if (error) {
    console.error('Error fetching attempts:', error)
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Lịch sử làm bài</h1>
          <p className="text-muted-foreground mt-2">
            Xem lại các bài thi bạn đã hoàn thành
          </p>
        </div>
      </div>

      {attempts && attempts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {attempts.map((attempt) => {
            const typedAttempt = attempt as AttemptWithTest
            const subjectLabels: Record<string, string> = {
              math: 'Toán học',
              physics: 'Vật lý',
              chemistry: 'Hóa học',
              biology: 'Sinh học',
              literature: 'Ngữ văn',
              history: 'Lịch sử',
              geography: 'Địa lý',
              civics: 'Giáo dục công dân',
              english: 'Tiếng Anh',
            }

            const score = typedAttempt.score || 0
            const getScoreColor = (score: number) => {
              if (score >= 8) return 'text-green-600'
              if (score >= 6) return 'text-yellow-600'
              return 'text-red-600'
            }

            return (
              <Card key={typedAttempt.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg line-clamp-2">{typedAttempt.test.title}</CardTitle>
                      <CardDescription className="mt-1">
                        Môn: {subjectLabels[typedAttempt.test.subject] || typedAttempt.test.subject}
                      </CardDescription>
                    </div>
                    <Badge className={getScoreColor(score)}>
                      {score.toFixed(1)}/10
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {new Date(typedAttempt.completed_at).toLocaleDateString('vi-VN')}
                    </div>
                    <div className="flex items-center gap-1">
                      <FileText className="w-4 h-4" />
                      {typedAttempt.test.total_questions || 0} câu
                    </div>
                  </div>

                  <div className="text-sm">
                    <span className="text-muted-foreground">Thời gian hoàn thành: </span>
                    {Math.floor(typedAttempt.time_spent_seconds / 60)}:{(typedAttempt.time_spent_seconds % 60).toString().padStart(2, '0')}
                  </div>

                  <Button asChild className="w-full">
                    <Link href={`/results/${typedAttempt.id}`}>
                      <Eye className="w-4 h-4 mr-2" />
                      Xem chi tiết
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card className="p-12 text-center">
          <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Chưa có bài thi nào</h3>
          <p className="text-muted-foreground mb-4">
            Bạn chưa hoàn thành bài thi nào. Hãy bắt đầu làm bài để xem lịch sử ở đây.
          </p>
          <Button asChild>
            <Link href="/tests">Làm bài thi</Link>
          </Button>
        </Card>
      )}
    </div>
  )
}
