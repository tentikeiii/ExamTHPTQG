'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Bot,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Minus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface StudentProgress {
  id: string
  name: string
  avatar: string
  avgScore: number
  previousScore: number
  completionRate: number
  weakSubjects: string[]
  strongSubjects: string[]
  lastActive: string
  trend: 'up' | 'down' | 'stable'
}

interface ResourceSuggestion {
  id: string
  title: string
  type: 'video' | 'document' | 'exercise' | 'book'
  subject: string
  targetStudents: string[]
  reason: string
  url?: string
  difficulty: 'easy' | 'medium' | 'hard'
}

interface AIInsightReport {
  generatedAt: string
  overallHealth: 'good' | 'warning' | 'critical'
  summary: string
  topIssues: string[]
  studentInsights: Array<{
    student: StudentProgress
    analysis: string
    priority: 'high' | 'medium' | 'low'
  }>
  resourceSuggestions: ResourceSuggestion[]
}

const TAB_OPTIONS = [
  { id: 'overview', label: 'Tổng quan AI' },
  { id: 'students', label: 'Theo dõi học viên' },
  { id: 'resources', label: 'Gợi ý ưu tiên học' },
] as const

const PRIORITY_CONFIG = {
  high: { label: 'Ưu tiên cao', className: 'border-red-200 bg-red-50 text-red-700' },
  medium: { label: 'Cần theo dõi', className: 'border-amber-200 bg-amber-50 text-amber-700' },
  low: { label: 'Ổn định', className: 'border-green-200 bg-green-50 text-green-700' },
}

const HEALTH_CONFIG = {
  good: { label: 'Tốt', className: 'border-green-200 bg-green-50 text-green-700' },
  warning: { label: 'Cần chú ý', className: 'border-amber-200 bg-amber-50 text-amber-700' },
  critical: { label: 'Nghiêm trọng', className: 'border-red-200 bg-red-50 text-red-700' },
}

const DIFFICULTY_LABEL = {
  easy: 'Cơ bản',
  medium: 'Trung bình',
  hard: 'Nâng cao',
}

function TrendIcon({ trend }: { trend: StudentProgress['trend'] }) {
  if (trend === 'up') return <TrendingUp className="h-4 w-4 text-green-600" />
  if (trend === 'down') return <TrendingDown className="h-4 w-4 text-red-600" />
  return <Minus className="h-4 w-4 text-muted-foreground" />
}

export function AdminAIInsightsPanel() {
  const [isLoading, setIsLoading] = useState(false)
  const [report, setReport] = useState<AIInsightReport | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<(typeof TAB_OPTIONS)[number]['id']>('overview')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const highPriorityCount = useMemo(
    () => report?.studentInsights.filter((item) => item.priority === 'high').length || 0,
    [report],
  )

  const avgScore = useMemo(() => {
    if (!report || report.studentInsights.length === 0) return '0.0'
    const total = report.studentInsights.reduce((acc, item) => acc + item.student.avgScore, 0)
    return (total / report.studentInsights.length).toFixed(1)
  }, [report])

  const fetchInsights = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/generate-ai-insights', { method: 'POST' })
      if (!response.ok) {
        throw new Error('Không thể lấy dữ liệu AI từ hệ thống.')
      }
      const data: AIInsightReport = await response.json()
      setReport(data)
      const firstHigh = data.studentInsights.find((item) => item.priority === 'high')
      if (firstHigh) {
        setExpanded(new Set([firstHigh.student.id]))
      } else {
        setExpanded(new Set())
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã có lỗi không xác định.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchInsights()
  }, [])

  const toggleExpand = (studentId: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(studentId)) next.delete(studentId)
      else next.add(studentId)
      return next
    })
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-100 bg-gradient-to-r from-blue-600 to-blue-500 p-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Bot className="h-5 w-5" />
              Giám sát AI
            </h2>
            <p className="mt-1 text-sm text-blue-100">
              Quản lý từng học sinh theo điểm, số bài đã làm, xu hướng thời gian làm bài và đề xuất phần cần ưu tiên học.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchInsights}
            disabled={isLoading}
            className="gap-2 bg-white/90 text-blue-700 hover:bg-white"
          >
            <RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
            {isLoading ? 'Đang cập nhật...' : 'Cập nhật phân tích'}
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!report && isLoading && (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          Đang tổng hợp dữ liệu và tạo báo cáo AI, vui lòng đợi...
        </div>
      )}

      {report && (
        <>
          <div className={cn('rounded-lg border p-4', HEALTH_CONFIG[report.overallHealth].className)}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">
                Trạng thái lớp học: {HEALTH_CONFIG[report.overallHealth].label}
              </p>
              <p className="text-xs opacity-80">Cập nhật lúc: {report.generatedAt}</p>
            </div>
            <p className="mt-2 text-sm">{report.summary}</p>
          </div>

          <div className="flex flex-wrap gap-2 border-b pb-2">
            {TAB_OPTIONS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'rounded-md px-3 py-2 text-sm font-medium',
                  activeTab === tab.id ? 'bg-blue-600 text-white' : 'text-muted-foreground hover:bg-muted',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div className="grid gap-4 md:grid-cols-4">
              <div className="rounded-lg border bg-card p-4">
                <p className="text-xs text-muted-foreground">Số học viên đang theo dõi</p>
                <p className="text-2xl font-bold">{report.studentInsights.length}</p>
              </div>
              <div className="rounded-lg border bg-card p-4">
                <p className="text-xs text-muted-foreground">Điểm trung bình lớp</p>
                <p className="text-2xl font-bold">{avgScore}</p>
              </div>
              <div className="rounded-lg border bg-card p-4">
                <p className="text-xs text-muted-foreground">Học viên cần ưu tiên</p>
                <p className="text-2xl font-bold text-red-600">{highPriorityCount}</p>
              </div>
              <div className="rounded-lg border bg-card p-4">
                <p className="text-xs text-muted-foreground">Vấn đề nổi bật</p>
                <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
                  {report.topIssues.slice(0, 2).map((issue) => (
                    <li key={issue}>- {issue}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'students' && (
            <div className="space-y-3">
              {report.studentInsights.map(({ student, analysis, priority }) => {
                const isOpen = expanded.has(student.id)
                const delta = (student.avgScore - student.previousScore).toFixed(1)
                const positive = student.avgScore >= student.previousScore
                return (
                  <div key={student.id} className={cn('overflow-hidden rounded-lg border', PRIORITY_CONFIG[priority].className)}>
                    <button
                      type="button"
                      onClick={() => toggleExpand(student.id)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70 text-xs font-bold">
                        {student.avatar}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">{student.name}</span>
                          <span className="rounded border px-1.5 py-0.5 text-[10px] font-medium">
                            {PRIORITY_CONFIG[priority].label}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-xs">
                          <span>Điểm TB: {student.avgScore}</span>
                          <span className={positive ? 'text-green-700' : 'text-red-700'}>
                            {positive ? '+' : ''}
                            {delta}
                          </span>
                          <span>Hoàn thành: {student.completionRate}%</span>
                          <TrendIcon trend={student.trend} />
                        </div>
                      </div>
                      {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>

                    {isOpen && (
                      <div className="space-y-3 border-t bg-white/60 px-4 pb-4 pt-3 text-sm">
                        <p>{analysis}</p>
                        <div className="grid gap-3 md:grid-cols-2">
                          <div>
                            <p className="mb-1 text-xs font-medium">Điểm mạnh</p>
                            <div className="flex flex-wrap gap-1">
                              {student.strongSubjects.map((item) => (
                                <Badge key={item} className="bg-green-100 text-green-700 hover:bg-green-100">
                                  {item}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <div>
                            <p className="mb-1 text-xs font-medium">Điểm yếu cần cải thiện</p>
                            <div className="flex flex-wrap gap-1">
                              {student.weakSubjects.map((item) => (
                                <Badge key={item} className="bg-red-100 text-red-700 hover:bg-red-100">
                                  {item}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground">Hoạt động gần nhất: {student.lastActive}</p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {activeTab === 'resources' && (
            <div className="space-y-3">
              {report.resourceSuggestions.map((resource) => (
                <div key={resource.id} className="rounded-lg border bg-card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{resource.title}</p>
                    <Badge variant="outline">{DIFFICULTY_LABEL[resource.difficulty]}</Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary">{resource.subject}</Badge>
                    <span>Dành cho: {resource.targetStudents.join(', ') || 'Toàn lớp'}</span>
                    {resource.url ? (
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                      >
                        Mở tài liệu <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{resource.reason}</p>
                </div>
              ))}
              {report.resourceSuggestions.length === 0 && (
                <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  Chưa có gợi ý tài liệu. Bạn hãy bổ sung thêm học liệu trong kho để AI đề xuất chính xác hơn.
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
