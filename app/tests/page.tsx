import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Clock, FileText, Play } from 'lucide-react'
import type { Test } from '@/lib/types'

export default async function TestsPage() {
  const supabase = await createClient()

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/auth/login')
  }

  // Fetch available tests
  const { data: tests, error } = await supabase
    .from('tests')
    .select('*')
    .eq('status', 'published')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching tests:', error)
  }

  // Check user's attempts for each test
  const testIds = tests?.map(t => t.id) || []
  const { data: attempts } = await supabase
    .from('attempts')
    .select('test_id')
    .eq('user_id', user.id)
    .in('test_id', testIds)

  const attemptedTestIds = new Set(attempts?.map(a => a.test_id) || [])

  return (
    <div className="max-w-6xl mx-auto space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Bài thi</h1>
          <p className="text-muted-foreground mt-2">
            Chọn bài thi để làm và kiểm tra kiến thức của bạn
          </p>
        </div>
      </div>

      {tests && tests.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tests.map((test) => {
            const hasAttempted = attemptedTestIds.has(test.id)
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

            return (
              <Card key={test.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg line-clamp-2">{test.title}</CardTitle>
                      <CardDescription className="mt-1">
                        Môn: {subjectLabels[test.subject] || test.subject}
                      </CardDescription>
                    </div>
                    {hasAttempted && (
                      <Badge variant="secondary" className="shrink-0">
                        Đã làm
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {test.duration_minutes} phút
                    </div>
                    <div className="flex items-center gap-1">
                      <FileText className="w-4 h-4" />
                      {test.total_questions || 0} câu
                    </div>
                  </div>

                  {test.uploaded_file_name && (
                    <div className="text-sm text-muted-foreground">
                      File đính kèm: {test.uploaded_file_name}
                    </div>
                  )}

                  <Button
                    asChild
                    className="w-full"
                    disabled={hasAttempted}
                  >
                    <Link href={hasAttempted ? '#' : `/exam/${test.id}`}>
                      <Play className="w-4 h-4 mr-2" />
                      {hasAttempted ? 'Đã hoàn thành' : 'Bắt đầu làm bài'}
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
          <p className="text-muted-foreground">
            Hiện tại chưa có bài thi nào được công bố. Vui lòng quay lại sau.
          </p>
        </Card>
      )}
    </div>
  )
}
