import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Plus, ArrowLeft, FileText, Pencil, Trash2, Clock } from 'lucide-react'
import { TestFilters } from '@/components/test-filters'
import { Empty } from '@/components/ui/empty'
import { DeleteTestButton } from '@/components/delete-test-button'
import type { Test } from '@/lib/types'

interface AdminTestsPageProps {
  searchParams: Promise<{ subject?: string }>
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

export default async function AdminTestsPage({ searchParams }: AdminTestsPageProps) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user?.id)
    .single()

  if (profile?.role !== 'admin') {
    redirect('/dashboard')
  }

  let query = supabase.from('tests').select('*').order('created_at', { ascending: false })

  if (params.subject && params.subject !== 'all') {
    query = query.eq('subject', params.subject)
  }

  const { data: tests } = await query

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/admin">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Quản lý đề thi</h1>
            <p className="text-muted-foreground">
              {tests?.length || 0} đề thi trong hệ thống
            </p>
          </div>
        </div>
        <Button asChild>
          <Link href="/admin/tests/new">
            <Plus className="h-4 w-4 mr-2" />
            Tạo đề thi
          </Link>
        </Button>
      </div>

      <TestFilters currentSubject={params.subject || 'all'} basePath="/admin/tests" />

      {tests && tests.length > 0 ? (
        <div className="space-y-4">
          {tests.map((test: Test) => (
            <Card key={test.id}>
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className={`w-2 h-16 rounded-full ${subjectColors[test.subject]}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium px-2 py-0.5 rounded bg-muted">
                        {subjectLabels[test.subject]}
                      </span>
                    </div>
                    <p className="font-semibold text-lg truncate">{test.title}</p>
                    <p className="text-sm text-muted-foreground flex items-center gap-4">
                      <span>{test.question_ids.length} câu hỏi</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {test.duration_minutes} phút
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" asChild>
                      <Link href={`/admin/tests/${test.id}`}>
                        <Pencil className="h-4 w-4" />
                      </Link>
                    </Button>
                    <DeleteTestButton testId={test.id} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-12">
          <Empty
            icon={<FileText className="h-10 w-10 text-muted-foreground" />} // ĐÃ FIX Ở ĐÂY: Bọc thẻ JSX và thêm class để icon hiển thị đẹp
            title="Chưa có đề thi"
            description="Tạo đề thi đầu tiên từ các câu hỏi có sẵn"
          >
            <Button asChild className="mt-4">
              <Link href="/admin/tests/new">
                <Plus className="h-4 w-4 mr-2" />
                Tạo đề thi đầu tiên
              </Link>
            </Button>
          </Empty>
        </Card>
      )}
    </div>
  )
}