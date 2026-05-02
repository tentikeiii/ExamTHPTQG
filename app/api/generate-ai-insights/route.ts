import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

type Trend = 'up' | 'down' | 'stable'
type Priority = 'high' | 'medium' | 'low'
type OverallHealth = 'good' | 'warning' | 'critical'
type ResourceType = 'video' | 'document' | 'exercise' | 'book'
type Difficulty = 'easy' | 'medium' | 'hard'

type StudentProfile = {
  id: string
  email: string
  full_name: string | null
  last_active_at: string | null
}

type AttemptRow = {
  user_id: string
  test_id: string
  score: number | null
  completed_at: string | null
  created_at: string
}

type TestRow = {
  id: string
  subject: 'math' | 'physics' | 'chemistry'
}

type MaterialRow = {
  id: string
  title: string
  subject: 'math' | 'physics' | 'chemistry'
  type: 'pdf' | 'video' | 'note'
  category: 'theory' | 'exam_practice' | 'formula' | 'sample_exercise' | null
}

type StudentProgress = {
  id: string
  name: string
  avatar: string
  avgScore: number
  previousScore: number
  completionRate: number
  weakSubjects: string[]
  strongSubjects: string[]
  lastActive: string
  trend: Trend
}

type StudentInsight = {
  student: StudentProgress
  analysis: string
  priority: Priority
}

type ResourceSuggestion = {
  id: string
  title: string
  type: ResourceType
  subject: string
  targetStudents: string[]
  reason: string
  url?: string
  difficulty: Difficulty
}

type AIInsightReport = {
  generatedAt: string
  overallHealth: OverallHealth
  summary: string
  topIssues: string[]
  studentInsights: StudentInsight[]
  resourceSuggestions: ResourceSuggestion[]
}

const SUBJECT_LABELS: Record<TestRow['subject'], string> = {
  math: 'Toán',
  physics: 'Vật lý',
  chemistry: 'Hóa học',
}

function toDisplayName(profile: StudentProfile) {
  const fallback = profile.email?.split('@')[0] ?? 'Học viên'
  return (profile.full_name || fallback || 'Học viên').trim()
}

function toAvatar(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'HV'
}

function average(values: number[]) {
  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function round(value: number, digits = 1) {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function toDifficulty(material: MaterialRow): Difficulty {
  if (material.category === 'exam_practice') return 'hard'
  if (material.category === 'sample_exercise') return 'medium'
  return 'easy'
}

function toResourceType(type: MaterialRow['type']): ResourceType {
  if (type === 'video') return 'video'
  if (type === 'pdf') return 'document'
  return 'book'
}

function buildInsight(profile: StudentProfile, attempts: AttemptRow[], testsById: Map<string, TestRow>): StudentInsight {
  const scoredAttempts = attempts
    .filter((attempt) => typeof attempt.score === 'number')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

  const recentScores = scoredAttempts.slice(0, 5).map((attempt) => Number(attempt.score ?? 0))
  const olderScores = scoredAttempts.slice(5, 10).map((attempt) => Number(attempt.score ?? 0))
  const avgScore = round(average(recentScores), 1)
  const previousScore = round(olderScores.length ? average(olderScores) : avgScore, 1)

  const completionSample = attempts.slice(0, 10)
  const completionRate = completionSample.length
    ? Math.round((completionSample.filter((attempt) => Boolean(attempt.completed_at)).length / completionSample.length) * 100)
    : 0

  const subjectBuckets = new Map<string, number[]>()
  for (const attempt of scoredAttempts) {
    const test = testsById.get(attempt.test_id)
    if (!test || typeof attempt.score !== 'number') continue
    const subject = SUBJECT_LABELS[test.subject]
    const bucket = subjectBuckets.get(subject) ?? []
    bucket.push(Number(attempt.score))
    subjectBuckets.set(subject, bucket)
  }

  const rankedSubjects = Array.from(subjectBuckets.entries())
    .map(([subject, scores]) => ({ subject, avg: average(scores) }))
    .sort((a, b) => b.avg - a.avg)

  const strongSubjects = rankedSubjects.slice(0, 2).map((entry) => entry.subject)
  const weakSubjects = rankedSubjects.slice(-2).reverse().map((entry) => entry.subject)

  const delta = avgScore - previousScore
  const trend: Trend = delta > 0.3 ? 'up' : delta < -0.3 ? 'down' : 'stable'

  let priority: Priority = 'low'
  if (avgScore < 5.5 || completionRate < 45 || trend === 'down') {
    priority = 'high'
  } else if (avgScore < 7 || completionRate < 70) {
    priority = 'medium'
  }

  const name = toDisplayName(profile)

  const analysis = [
    `Điểm trung bình gần đây ${avgScore}/10 (${delta >= 0 ? '+' : ''}${round(delta, 1)} so với trước).`,
    weakSubjects.length > 0 ? `Nên tập trung cải thiện ${weakSubjects.join(', ')}.` : 'Cần bổ sung dữ liệu theo môn để đánh giá sau hơn.',
    `Tỷ lệ hoàn thành bài làm đạt ${completionRate}%.`,
  ].join(' ')

  return {
    student: {
      id: profile.id,
      name,
      avatar: toAvatar(name),
      avgScore,
      previousScore,
      completionRate,
      weakSubjects,
      strongSubjects,
      lastActive: profile.last_active_at ?? profile.email,
      trend,
    },
    analysis,
    priority,
  }
}

function buildResourceSuggestions(
  studentInsights: StudentInsight[],
  materials: MaterialRow[],
): ResourceSuggestion[] {
  const bySubject = new Map<string, MaterialRow[]>()
  for (const material of materials) {
    const subjectLabel = SUBJECT_LABELS[material.subject]
    const list = bySubject.get(subjectLabel) ?? []
    list.push(material)
    bySubject.set(subjectLabel, list)
  }

  const weakCount = new Map<string, number>()
  for (const insight of studentInsights) {
    for (const subject of insight.student.weakSubjects) {
      weakCount.set(subject, (weakCount.get(subject) ?? 0) + 1)
    }
  }

  const weakSubjects = Array.from(weakCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([subject]) => subject)

  const suggestions: ResourceSuggestion[] = []
  for (const subject of weakSubjects) {
    const candidates = (bySubject.get(subject) ?? []).slice(0, 2)
    const targetStudents = studentInsights
      .filter((insight) => insight.student.weakSubjects.includes(subject))
      .slice(0, 5)
      .map((insight) => insight.student.name)

    for (const material of candidates) {
      suggestions.push({
        id: material.id,
        title: material.title,
        type: toResourceType(material.type),
        subject,
        targetStudents,
        reason: `Nhiều học viên đang yếu ${subject}, nên ưu tiên tài liệu này để ôn tập có hệ thống.`,
        difficulty: toDifficulty(material),
      })
    }
  }

  return suggestions
}

function buildReport(studentInsights: StudentInsight[], resourceSuggestions: ResourceSuggestion[]): AIInsightReport {
  const highCount = studentInsights.filter((insight) => insight.priority === 'high').length
  const mediumCount = studentInsights.filter((insight) => insight.priority === 'medium').length
  const total = studentInsights.length || 1
  const highRatio = highCount / total

  const overallHealth: OverallHealth =
    highRatio > 0.35 ? 'critical' : highRatio > 0.15 || mediumCount > highCount ? 'warning' : 'good'

  const topIssues: string[] = []
  if (highCount > 0) {
    topIssues.push(`${highCount} học viên cần can thiệp ngay do xu hướng điểm giảm hoặc tỷ lệ hoàn thành thấp.`)
  }
  if (mediumCount > 0) {
    topIssues.push(`${mediumCount} học viên cần được theo dõi sát trong tuần tới.`)
  }
  if (resourceSuggestions.length === 0) {
    topIssues.push('Chưa có tài liệu gợi ý tự động cho các môn đang yếu.')
  }

  const summary =
    overallHealth === 'critical'
      ? 'Lớp học đang ở mức cảnh báo cao. Cần ưu tiên nhóm học viên điểm thấp và bổ sung tài liệu ôn tập theo môn yếu.'
      : overallHealth === 'warning'
      ? 'Lớp học có dấu hiệu cần can thiệp có mục tiêu. Nhóm học viên trung bình cần được theo sát để tránh giảm phong độ.'
      : 'Tình hình lớp học ổn định. Nên duy trì nhịp học và tiếp tục cá nhân hóa tài liệu bổ trợ.'

  return {
    generatedAt: new Date().toLocaleString('vi-VN'),
    overallHealth,
    summary,
    topIssues,
    studentInsights,
    resourceSuggestions,
  }
}

async function assertAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false as const, status: 401 }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    return { ok: false as const, status: 403 }
  }

  return { ok: true as const }
}

export async function POST() {
  const auth = await assertAdmin()
  if (!auth.ok) {
    return NextResponse.json({ error: auth.status === 401 ? 'Unauthorized' : 'Forbidden' }, { status: auth.status })
  }

  try {
    const admin = createAdminClient()

    const [profilesResult, attemptsResult, testsResult, materialsResult] = await Promise.all([
      admin
        .from('profiles')
        .select('id, email, full_name, last_active_at, role')
        .eq('role', 'student')
        .limit(200),
      admin
        .from('attempts')
        .select('user_id, test_id, score, completed_at, created_at')
        .order('created_at', { ascending: false })
        .limit(4000),
      admin
        .from('tests')
        .select('id, subject'),
      admin
        .from('materials')
        .select('id, title, subject, type, category')
        .limit(300),
    ])

    if (profilesResult.error || attemptsResult.error || testsResult.error || materialsResult.error) {
      const message =
        profilesResult.error?.message ||
        attemptsResult.error?.message ||
        testsResult.error?.message ||
        materialsResult.error?.message ||
        'Failed to collect insight data'

      return NextResponse.json({ error: message }, { status: 400 })
    }

    const profiles = (profilesResult.data ?? []) as StudentProfile[]
    const attempts = (attemptsResult.data ?? []) as AttemptRow[]
    const tests = (testsResult.data ?? []) as TestRow[]
    const materials = (materialsResult.data ?? []) as MaterialRow[]

    const testsById = new Map(tests.map((test) => [test.id, test]))
    const attemptsByUser = new Map<string, AttemptRow[]>()

    for (const attempt of attempts) {
      const list = attemptsByUser.get(attempt.user_id) ?? []
      list.push(attempt)
      attemptsByUser.set(attempt.user_id, list)
    }

    const studentInsights = profiles
      .map((profile) => buildInsight(profile, attemptsByUser.get(profile.id) ?? [], testsById))
      .sort((a, b) => {
        const priorityOrder: Record<Priority, number> = { high: 0, medium: 1, low: 2 }
        return priorityOrder[a.priority] - priorityOrder[b.priority]
      })

    const resourceSuggestions = buildResourceSuggestions(studentInsights, materials)
    const report = buildReport(studentInsights, resourceSuggestions)

    return NextResponse.json(report)
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unexpected error' },
      { status: 500 },
    )
  }
}
