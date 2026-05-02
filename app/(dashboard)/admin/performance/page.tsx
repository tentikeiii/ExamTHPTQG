import Link from 'next/link'
import { ArrowLeft, BarChart3, Users, TrendingUp, Award, Clock3 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { requireAdmin } from '@/lib/auth'
import { AdminAIInsightsPanel } from '@/components/admin-ai-insights-panel'

const subjectLabels: Record<string, string> = {
  math: 'Toán',
  physics: 'Vật lý',
  chemistry: 'Hóa học',
}

const moduleLabels: Record<string, string> = {
  theory: 'Lý thuyết',
  exam_practice: 'Luyện thi',
  formula: 'Công thức',
  sample_exercise: 'Bài tập mẫu',
  test: 'Làm đề',
}

export default async function AdminPerformancePage() {
  const { supabase } = await requireAdmin()

  const { data: attempts } = await supabase
    .from('attempts')
    .select(`
      *,
      profiles:user_id (email, full_name),
      tests:test_id (title, subject)
    `)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })
    .limit(100)

  const flaggedAgg = new Map<string, { count: number; totalSeconds: number }>()
  for (const a of attempts || []) {
    const flagged: string[] = Array.isArray((a as any).flagged_questions) ? (a as any).flagged_questions : []
    const timePerQuestion: Record<string, number> =
      (a as any).time_per_question && typeof (a as any).time_per_question === 'object' ? (a as any).time_per_question : {}

    for (const qid of flagged) {
      const current = flaggedAgg.get(qid) || { count: 0, totalSeconds: 0 }
      current.count += 1
      current.totalSeconds += Number(timePerQuestion[qid]) || 0
      flaggedAgg.set(qid, current)
    }
  }

  const topFlagged = [...flaggedAgg.entries()]
    .map(([questionId, v]) => ({
      questionId,
      count: v.count,
      avgSeconds: v.count > 0 ? v.totalSeconds / v.count : 0,
    }))
    .sort((a, b) => b.count - a.count || b.avgSeconds - a.avgSeconds)
    .slice(0, 20)

  const { data: flaggedQuestions } =
    topFlagged.length > 0
      ? await supabase
          .from('questions')
          .select('id, subject, topic, difficulty, question')
          .in('id', topFlagged.map((t) => t.questionId))
      : { data: [] as any[] }

  const flaggedQuestionsById = new Map<string, any>((flaggedQuestions || []).map((q: any) => [q.id, q]))

  const { data: students } = await supabase.from('profiles').select('*').eq('role', 'student')
  const { data: sessions } = await supabase
    .from('learning_sessions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(300)

  const totalAttempts = attempts?.length || 0
  const avgScore =
    attempts && attempts.length > 0
      ? attempts.reduce((sum, a) => sum + (Number(a.score) || 0), 0) / attempts.length
      : 0

  const studentPerformance =
    students
      ?.map((student) => {
        const studentAttempts = attempts?.filter((a) => a.user_id === student.id) || []
        const avgStudentScore =
          studentAttempts.length > 0
            ? studentAttempts.reduce((sum, a) => sum + (Number(a.score) || 0), 0) / studentAttempts.length
            : null

        return {
          ...student,
          attemptCount: studentAttempts.length,
          avgScore: avgStudentScore,
        }
      })
      .sort((a, b) => (b.avgScore || 0) - (a.avgScore || 0)) || []

  const subjectPerformance = ['math', 'physics', 'chemistry'].map((subject) => {
    const subjectAttempts = attempts?.filter((a) => a.tests?.subject === subject) || []
    const avg =
      subjectAttempts.length > 0
        ? subjectAttempts.reduce((sum, a) => sum + (Number(a.score) || 0), 0) / subjectAttempts.length
        : 0
    return {
      subject,
      label: subjectLabels[subject],
      attemptCount: subjectAttempts.length,
      avgScore: avg,
    }
  })

  const moduleStats = new Map<string, { totalMinutes: number; avgProgress: number; count: number }>()
  for (const session of sessions || []) {
    const current = moduleStats.get(session.module_type) || { totalMinutes: 0, avgProgress: 0, count: 0 }
    current.totalMinutes += Number(session.duration_minutes) || 0
    current.avgProgress += Number(session.progress_percent) || 0
    current.count += 1
    moduleStats.set(session.module_type, current)
  }

  const formatSeconds = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/admin">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BarChart3 className="h-6 w-6" />
            Giám sát học tập
          </h1>
          <p className="text-muted-foreground">
            Theo dõi điểm số, tiến độ, thời gian học và điều phối AI trong cùng một màn hình.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng học sinh</CardDescription>
            <CardTitle className="text-3xl">{students?.length || 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-sm text-muted-foreground">
              <Users className="h-4 w-4 mr-1" />
              Đã đăng ký
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng bài làm</CardDescription>
            <CardTitle className="text-3xl">{totalAttempts}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-sm text-muted-foreground">
              <BarChart3 className="h-4 w-4 mr-1" />
              Đã hoàn thành
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Điểm trung bình</CardDescription>
            <CardTitle className="text-3xl">{avgScore.toFixed(2)}/10</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-sm text-muted-foreground">
              <TrendingUp className="h-4 w-4 mr-1 text-green-500" />
              Toàn hệ thống
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Học sinh nổi bật</CardDescription>
            <CardTitle className="text-3xl">
              {studentPerformance.filter((s) => (s.avgScore || 0) >= 8).length}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-sm text-muted-foreground">
              <Award className="h-4 w-4 mr-1 text-yellow-500" />
              Điểm TB từ 8.0
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Kết quả theo môn học</CardTitle>
          <CardDescription>Điểm trung bình theo từng môn.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {subjectPerformance.map((subject) => (
              <div key={subject.subject} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{subject.label}</span>
                    <Badge variant="outline">{subject.attemptCount} bài</Badge>
                  </div>
                  <span className="font-bold">{subject.avgScore.toFixed(2)}/10</span>
                </div>
                <Progress value={(subject.avgScore / 10) * 100} className="h-2" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Thời gian và tiến độ học theo module</CardTitle>
          <CardDescription>Dữ liệu từ learning session của user.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {[...moduleStats.entries()].map(([key, value]) => (
            <div key={key} className="rounded-lg border p-3">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <p className="font-medium">{moduleLabels[key] || key}</p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock3 className="h-4 w-4" />
                    {value.totalMinutes} phút
                  </span>
                  <span>Tiến độ TB: {(value.avgProgress / Math.max(value.count, 1)).toFixed(1)}%</span>
                </div>
              </div>
            </div>
          ))}
          {moduleStats.size === 0 && (
            <p className="text-sm text-muted-foreground">Chưa có dữ liệu học tập theo module.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Câu bị cắm cờ nhiều nhất</CardTitle>
          <CardDescription>
            Học viên cắm cờ khi phân vân/không biết làm. Dùng để ưu tiên ra thêm câu hoặc ôn kỹ dạng đó.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {topFlagged.map((item) => {
            const q = flaggedQuestionsById.get(item.questionId)
            return (
              <div key={item.questionId} className="rounded-lg border p-3 space-y-1">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{q?.question || item.questionId}</p>
                    <p className="text-xs text-muted-foreground">
                      {q?.subject || 'unknown'} • {q?.topic || 'unknown'} {q?.difficulty ? `• ${q.difficulty}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Badge variant="outline">{item.count} cờ</Badge>
                    <Badge variant="secondary">TB {formatSeconds(item.avgSeconds)} / câu</Badge>
                  </div>
                </div>
              </div>
            )
          })}
          {topFlagged.length === 0 && (
            <p className="text-sm text-muted-foreground">Chưa có dữ liệu cắm cờ.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bài làm gần đây</CardTitle>
          <CardDescription>Mở để xem thời gian làm theo từng câu và các câu đã cắm cờ.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {(attempts || []).slice(0, 20).map((a: any) => (
            <div key={a.id} className="rounded-lg border p-3">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <p className="font-medium truncate">{a.tests?.title || a.test_id}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {a.profiles?.full_name || a.profiles?.email || a.user_id} • {a.completed_at || a.created_at}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="outline">{(Number(a.score) || 0).toFixed(2)}/10</Badge>
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`/admin/attempts/${a.id}`}>Xem chi tiết</Link>
                  </Button>
                </div>
              </div>
            </div>
          ))}
          {(attempts || []).length === 0 && (
            <p className="text-sm text-muted-foreground">Chưa có bài làm.</p>
          )}
        </CardContent>
      </Card>

      <AdminAIInsightsPanel />
    </div>
  )
}
