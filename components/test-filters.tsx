'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface TestFiltersProps {
  currentSubject: string
  basePath?: string
}

const subjects = [
  { value: 'all', label: 'Tất cả' },
  { value: 'math', label: 'Toán học' },
  { value: 'physics', label: 'Vật lý' },
  { value: 'chemistry', label: 'Hóa học' },
]

export function TestFilters({ currentSubject, basePath = '/tests' }: TestFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const handleFilter = (subject: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (subject === 'all') {
      params.delete('subject')
    } else {
      params.set('subject', subject)
    }
    const query = params.toString()
    router.push(query ? `${basePath}?${query}` : basePath)
  }

  return (
    <div className="flex flex-wrap gap-2">
      {subjects.map((subject) => (
        <Button
          key={subject.value}
          variant={currentSubject === subject.value ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleFilter(subject.value)}
          className={cn(
            currentSubject === subject.value && 'bg-primary text-primary-foreground'
          )}
        >
          {subject.label}
        </Button>
      ))}
    </div>
  )
}
