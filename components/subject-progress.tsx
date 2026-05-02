'use client'

import type { AttemptWithTest } from '@/lib/types'
import { TrendingUp } from 'lucide-react'

interface SubjectProgressProps {
  attempts: AttemptWithTest[]
}

const subjects = [
  { key: 'math', label: 'Toán học', color: 'bg-blue-500' },
  { key: 'physics', label: 'Vật lý', color: 'bg-green-500' },
  { key: 'chemistry', label: 'Hóa học', color: 'bg-orange-500' },
]

export function SubjectProgress({ attempts }: SubjectProgressProps) {
  if (attempts.length === 0) {
    return (
      <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-6 rounded-lg border-dashed p-6 text-center md:p-12">
        <div className="bg-muted flex size-10 items-center justify-center rounded-lg">
          <TrendingUp className="size-6" />
        </div>
        <div className="flex max-w-sm flex-col items-center gap-2">
          <p className="text-lg font-medium tracking-tight">Chưa có dữ liệu</p>
          <p className="text-muted-foreground text-sm">Hoàn thành một số bài thi để xem tiến độ</p>
        </div>
      </div>
    )
  }

  const subjectStats = subjects.map((subject) => {
    const subjectAttempts = attempts.filter((a) => a.test?.subject === subject.key)
    const avgScore = subjectAttempts.length
      ? subjectAttempts.reduce((acc, a) => acc + (a.score || 0), 0) / subjectAttempts.length
      : 0
    return {
      ...subject,
      avgScore: avgScore.toFixed(1),
      count: subjectAttempts.length,
      percentage: (avgScore / 10) * 100,
    }
  })

  return (
    <div className="space-y-6">
      {subjectStats.map((subject) => (
        <div key={subject.key} className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{subject.label}</span>
            <span className="text-muted-foreground">
              {subject.avgScore}/10 ({subject.count} bài)
            </span>
          </div>
          <div className="h-3 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full ${subject.color} transition-all duration-500`}
              style={{ width: `${subject.percentage}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}