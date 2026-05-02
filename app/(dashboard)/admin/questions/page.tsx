import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Plus, ArrowLeft, HelpCircle, Pencil } from 'lucide-react'
import { AdminQuestionSubjectFilters } from '@/components/admin-question-subject-filters'
import { Empty } from '@/components/ui/empty'
import { DeleteQuestionButton } from '@/components/delete-question-button'
import type { Question, QuestionFormat, TrueFalseOptions } from '@/lib/types'

interface AdminQuestionsPageProps {
  searchParams: Promise<{ subject?: string }>
}

const QUESTION_TYPE_LABELS = [
  'Nhận biết',
  'Thông hiểu',
  'Vận dụng',
  'Vận dụng cao',
  'Đúng / Sai',
  'Trả lời ngắn',
] as const

function getQuestionType(topic: string) {
  const match = topic?.match(/^\[([^\]]+)\]\s*/)
  const label = match?.[1]?.trim()
  return QUESTION_TYPE_LABELS.includes(label as (typeof QUESTION_TYPE_LABELS)[number]) ? label : 'Chưa phân loại'
}

function stripTypePrefix(topic: string) {
  return topic?.replace(/^\[[^\]]+\]\s*/, '').trim() || topic
}

function getStorageFormat(q: Question): QuestionFormat {
  if (q.question_format) return q.question_format
  const o = q.options as { statements?: unknown; sample_answer?: string }
  if (o && Array.isArray(o.statements)) return 'true_false'
  if (o && typeof o.sample_answer === 'string' && o.sample_answer.length > 0) return 'short_answer'
  return 'mcq'
}

function formatPreviewLine(q: Question) {
  const fmt = getStorageFormat(q)
  if (fmt === 'true_false') {
    const n = (q.options as TrueFalseOptions).statements?.length ?? 0
    return `Đúng / Sai: ${n} mệnh đề`
  }
  if (fmt === 'short_answer') {
    return 'Trả lời ngắn (đoạn văn)'
  }
  return `Trắc nghiệm 4 lựa chọn — Đáp án: ${q.correct_answer}`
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

export default async function AdminQuestionsPage({ searchParams }: AdminQuestionsPageProps) {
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

  let query = supabase.from('questions').select('*').order('created_at', { ascending: false })

  if (params.subject && params.subject !== 'all') {
    query = query.eq('subject', params.subject)
  }

  const { data: questions } = await query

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
            <h1 className="text-3xl font-bold tracking-tight">Quản lý câu hỏi</h1>
            <p className="text-muted-foreground">
              {questions?.length || 0} câu hỏi trong hệ thống
            </p>
          </div>
        </div>
        <Button asChild>
          <Link href="/admin/questions/new">
            <Plus className="h-4 w-4 mr-2" />
            Thêm câu hỏi
          </Link>
        </Button>
      </div>

      <AdminQuestionSubjectFilters currentSubject={params.subject || 'all'} />

      {questions && questions.length > 0 ? (
        <div className="space-y-6">
          {Object.entries(
            questions.reduce<Record<string, Question[]>>((acc, question) => {
              const type = getQuestionType(question.topic)
              if (!acc[type]) acc[type] = []
              acc[type].push(question)
              return acc
            }, {}),
          ).map(([type, groupedQuestions]) => (
            <section key={type} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">{type}</h2>
                <span className="text-sm text-muted-foreground">{groupedQuestions.length} câu</span>
              </div>
              <div className="space-y-3">
                {groupedQuestions.map((question) => (
                  <Card key={question.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className={`w-2 h-full min-h-[60px] rounded-full ${subjectColors[question.subject]}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs font-medium px-2 py-0.5 rounded bg-muted">
                              {subjectLabels[question.subject]}
                            </span>
                            <span className="text-xs text-muted-foreground">{stripTypePrefix(question.topic)}</span>
                          </div>
                          <p className="line-clamp-2">{question.question}</p>
                          <p className="text-sm text-muted-foreground mt-1">
                            {formatPreviewLine(question)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="icon" asChild>
                            <Link href={`/admin/questions/${question.id}`}>
                              <Pencil className="h-4 w-4" />
                            </Link>
                          </Button>
                          <DeleteQuestionButton questionId={question.id} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Card className="p-12">
          <Empty
            icon={<HelpCircle className="h-10 w-10" />}
            title="Chưa có câu hỏi"
            description="Bắt đầu thêm câu hỏi để tạo ngân hàng đề"
          >
            <Button asChild className="mt-4">
              <Link href="/admin/questions/new">
                <Plus className="h-4 w-4 mr-2" />
                Thêm câu hỏi đầu tiên
              </Link>
            </Button>
          </Empty>
        </Card>
      )}
    </div>
  )
}
