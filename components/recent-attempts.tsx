import type { AttemptWithTest } from '@/lib/types'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { vi } from 'date-fns/locale'
import { Button } from '@/components/ui/button'
import { FileText, ChevronRight } from 'lucide-react'

interface RecentAttemptsProps {
  attempts: AttemptWithTest[]
}

const subjectLabels: Record<string, string> = {
  math: 'Toán',
  physics: 'Lý',
  chemistry: 'Hóa',
}

const subjectColors: Record<string, string> = {
  math: 'bg-blue-500',
  physics: 'bg-green-500',
  chemistry: 'bg-orange-500',
}

export function RecentAttempts({ attempts }: RecentAttemptsProps) {
  if (attempts.length === 0) {
    return (
      <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-6 rounded-lg border-dashed p-6 text-center md:p-12">
        <div className="bg-muted flex size-10 items-center justify-center rounded-lg">
          <FileText className="size-6" />
        </div>
        <div className="flex max-w-sm flex-col items-center gap-2">
          <p className="text-lg font-medium tracking-tight">Chưa có bài thi nào</p>
          <p className="text-muted-foreground text-sm">Bắt đầu làm bài thi để theo dõi tiến độ của bạn</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {attempts.map((attempt) => (
        <Link
          key={attempt.id}
          href={`/results/${attempt.id}`}
          className="flex items-center gap-4 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
        >
          <div className={`w-2 h-8 rounded-full ${subjectColors[attempt.test?.subject ?? 'math']}`} />
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">{attempt.test?.title}</p>
            <p className="text-sm text-muted-foreground">
              {subjectLabels[attempt.test?.subject ?? 'math']}
              {attempt.completed_at && (
                <>
                  {' • '}
                  {formatDistanceToNow(new Date(attempt.completed_at), {
                    addSuffix: true,
                    locale: vi,
                  })}
                </>
              )}
            </p>
          </div>
          <div className="text-right">
            <p className="font-bold text-lg">{attempt.score?.toFixed(1)}</p>
            <p className="text-xs text-muted-foreground">điểm</p>
          </div>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </Link>
      ))}
      <Button variant="ghost" className="w-full" asChild>
        <Link href="/history">Xem tất cả</Link>
      </Button>
    </div>
  )
}