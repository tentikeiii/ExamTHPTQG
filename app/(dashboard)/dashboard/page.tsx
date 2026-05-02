import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { FileText, CheckCircle, Clock, TrendingUp, ArrowRight } from 'lucide-react'
import { RecentAttempts } from '@/components/recent-attempts'
import { SubjectProgress } from '@/components/subject-progress'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Get user stats
  const { data: attempts } = await supabase
    .from('attempts')
    .select('*, test:tests(*)')
    .eq('user_id', user?.id)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })

  const { count: testsCount } = await supabase
    .from('tests')
    .select('*', { count: 'exact', head: true })

  const completedTests = attempts?.length || 0
  const averageScore = attempts?.length
    ? (attempts.reduce((acc, a) => acc + (a.score || 0), 0) / attempts.length).toFixed(1)
    : 0
  const totalTime = attempts?.reduce((acc, a) => {
    if (a.started_at && a.completed_at) {
      const start = new Date(a.started_at).getTime()
      const end = new Date(a.completed_at).getTime()
      return acc + (end - start)
    }
    return acc
  }, 0) || 0
  const totalHours = Math.round(totalTime / (1000 * 60 * 60) * 10) / 10

  const stats = [
    {
      label: 'Đề thi có sẵn',
      value: testsCount || 0,
      icon: FileText,
      color: 'text-blue-500',
      bg: 'bg-blue-500/10',
    },
    {
      label: 'Đã hoàn thành',
      value: completedTests,
      icon: CheckCircle,
      color: 'text-green-500',
      bg: 'bg-green-500/10',
    },
    {
      label: 'Điểm trung bình',
      value: `${averageScore}/10`,
      icon: TrendingUp,
      color: 'text-orange-500',
      bg: 'bg-orange-500/10',
    },
    {
      label: 'Thời gian học',
      value: `${totalHours}h`,
      icon: Clock,
      color: 'text-purple-500',
      bg: 'bg-purple-500/10',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Xin chào!</h1>
        <p className="text-muted-foreground mt-1">
          Chào mừng bạn đến với hệ thống luyện thi THPTQG
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-lg ${stat.bg}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick actions */}
      <Card>
        <CardHeader>
          <CardTitle>Bắt đầu ngay</CardTitle>
          <CardDescription>Chọn môn học để luyện tập</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { subject: 'math', label: 'Toán học', color: 'bg-blue-500' },
              { subject: 'physics', label: 'Vật lý', color: 'bg-green-500' },
              { subject: 'chemistry', label: 'Hóa học', color: 'bg-orange-500' },
            ].map((item) => (
              <Button
                key={item.subject}
                variant="outline"
                className="h-auto py-6 flex flex-col gap-2"
                asChild
              >
                <Link href={`/tests?subject=${item.subject}`}>
                  <div className={`w-3 h-3 rounded-full ${item.color}`} />
                  <span className="font-medium">{item.label}</span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Content grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent attempts */}
        <Card>
          <CardHeader>
            <CardTitle>Bài thi gần đây</CardTitle>
            <CardDescription>Các bài thi bạn đã hoàn thành</CardDescription>
          </CardHeader>
          <CardContent>
            <RecentAttempts attempts={attempts?.slice(0, 5) || []} />
          </CardContent>
        </Card>

        {/* Subject progress */}
        <Card>
          <CardHeader>
            <CardTitle>Tiến độ theo môn</CardTitle>
            <CardDescription>Điểm trung bình theo từng môn học</CardDescription>
          </CardHeader>
          <CardContent>
            <SubjectProgress attempts={attempts || []} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
