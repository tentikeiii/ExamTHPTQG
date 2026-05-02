'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ArrowLeft, Loader2, Plus, Save, Trash2 } from 'lucide-react'
import Link from 'next/link'
import type { Question, QuestionFormat, ShortAnswerOptions, Subject, TrueFalseOptions } from '@/lib/types'

interface QuestionFormProps {
  question?: Question
}

const QUESTION_TYPES = [
  { value: 'nhan-biet', label: 'Nhận biết' },
  { value: 'thong-hieu', label: 'Thông hiểu' },
  { value: 'van-dung', label: 'Vận dụng' },
  { value: 'van-dung-cao', label: 'Vận dụng cao' },
  { value: 'dung-sai', label: 'Đúng / Sai' },
  { value: 'tra-loi-ngan', label: 'Trả lời ngắn' },
] as const

const DEFAULT_TF_ROWS = 4

function detectBloomFromTopic(rawTopic?: string) {
  if (!rawTopic) return 'nhan-biet'
  const match = rawTopic.match(/^\[([^\]]+)\]\s*/)
  if (!match) return 'nhan-biet'
  const label = match[1].trim().toLowerCase()
  const found = QUESTION_TYPES.find((item) => item.label.toLowerCase() === label)
  return found?.value ?? 'nhan-biet'
}

function stripTypePrefix(rawTopic?: string) {
  if (!rawTopic) return ''
  return rawTopic.replace(/^\[[^\]]+\]\s*/, '').trim()
}

function buildTopicWithBloom(bloom: string, topic: string) {
  const label = QUESTION_TYPES.find((item) => item.value === bloom)?.label || 'Nhận biết'
  return `[${label}] ${topic.trim()}`
}

function inferStorageFormat(q: Question): QuestionFormat {
  if (q.question_format) return q.question_format
  const o = q.options as { statements?: unknown; sample_answer?: string }
  if (o && Array.isArray(o.statements)) return 'true_false'
  if (o && typeof o.sample_answer === 'string' && o.sample_answer.length > 0) return 'short_answer'
  return 'mcq'
}

function formBloomToStorageFormat(bloom: string): QuestionFormat {
  if (bloom === 'dung-sai') return 'true_false'
  if (bloom === 'tra-loi-ngan') return 'short_answer'
  return 'mcq'
}

function getBloomForForm(q?: Question): string {
  if (!q) return 'nhan-biet'
  const fmt = inferStorageFormat(q)
  if (fmt === 'true_false') return 'dung-sai'
  if (fmt === 'short_answer') return 'tra-loi-ngan'
  return detectBloomFromTopic(q.topic)
}

function parseTrueFalseInitial(q?: Question) {
  const opts = q?.options as TrueFalseOptions | undefined
  if (opts?.statements && opts.statements.length > 0) {
    return opts.statements.map((s) => ({
      content: s.content,
      is_true: s.is_true,
    }))
  }
  return Array.from({ length: DEFAULT_TF_ROWS }, () => ({ content: '', is_true: true as boolean }))
}

function parseShortInitial(q?: Question) {
  const o = q?.options as ShortAnswerOptions | undefined
  return o?.sample_answer || ''
}

export function QuestionForm({ question }: QuestionFormProps) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    subject: question?.subject || 'math',
    question_type: getBloomForForm(question),
    topic: stripTypePrefix(question?.topic),
    question: question?.question || '',
    optionA: (question?.options as { A?: string })?.A || '',
    optionB: (question?.options as { B?: string })?.B || '',
    optionC: (question?.options as { C?: string })?.C || '',
    optionD: (question?.options as { D?: string })?.D || '',
    correct_answer: question?.correct_answer === 'N/A' ? 'A' : (question?.correct_answer || 'A'),
    explanation: question?.explanation || '',
    tfStatements: parseTrueFalseInitial(question),
    shortSample: parseShortInitial(question),
  })

  const isMcq = formData.question_type !== 'dung-sai' && formData.question_type !== 'tra-loi-ngan'
  const isTrueFalse = formData.question_type === 'dung-sai'
  const isShort = formData.question_type === 'tra-loi-ngan'

  const addStatement = () => {
    setFormData((prev) => ({
      ...prev,
      tfStatements: [...prev.tfStatements, { content: '', is_true: true }],
    }))
  }

  const removeStatement = (index: number) => {
    setFormData((prev) => {
      if (prev.tfStatements.length <= 2) return prev
      return {
        ...prev,
        tfStatements: prev.tfStatements.filter((_, i) => i !== index),
      }
    })
  }

  const updateStatement = (index: number, patch: Partial<{ content: string; is_true: boolean }>) => {
    setFormData((prev) => ({
      ...prev,
      tfStatements: prev.tfStatements.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const storageFormat = formBloomToStorageFormat(formData.question_type)
    const topic = buildTopicWithBloom(formData.question_type, formData.topic)

    let data: Record<string, unknown>

    if (isTrueFalse) {
      const statements = formData.tfStatements
        .map((s) => ({ content: s.content.trim(), is_true: s.is_true }))
        .filter((s) => s.content.length > 0)

      if (statements.length < 2) {
        setError('Đúng / Sai: cần ít nhất 2 mệnh đề có nội dung.')
        setLoading(false)
        return
      }

      const hasBoth = statements.some((s) => s.is_true) && statements.some((s) => !s.is_true)
      if (!hasBoth) {
        setError('Đúng / Sai: cần có cả mệnh đúng và mệnh sai trong đáp án mẫu (ít nhất một Đúng và một Sai).')
        setLoading(false)
        return
      }

      data = {
        subject: formData.subject as Subject,
        topic,
        question_format: 'true_false' as const,
        question: formData.question,
        options: { statements } satisfies TrueFalseOptions,
        correct_answer: 'N/A',
        explanation: formData.explanation || null,
      }
    } else if (isShort) {
      const sample = formData.shortSample.trim()
      if (sample.length < 10) {
        setError('Trả lời ngắn: cần nhập đáp án mẫu dạng đoạn (ít nhất 10 ký tự).')
        setLoading(false)
        return
      }

      data = {
        subject: formData.subject as Subject,
        topic,
        question_format: 'short_answer' as const,
        question: formData.question,
        options: { sample_answer: formData.shortSample } satisfies ShortAnswerOptions,
        correct_answer: 'N/A',
        explanation: formData.explanation || null,
      }
    } else {
      data = {
        subject: formData.subject as Subject,
        topic,
        question_format: 'mcq' as const,
        question: formData.question,
        options: {
          A: formData.optionA,
          B: formData.optionB,
          C: formData.optionC,
          D: formData.optionD,
        },
        correct_answer: formData.correct_answer,
        explanation: formData.explanation || null,
      }
    }

    let result
    if (question) {
      result = await supabase.from('questions').update(data).eq('id', question.id)
    } else {
      result = await supabase.from('questions').insert(data)
    }

    if (result.error) {
      setError(
        result.error.message.includes('question_format') || result.error.message.includes('schema cache')
          ? 'Cơ sở dữ liệu chưa cập nhật. Hãy chạy file scripts/004_questions_formats.sql trên Supabase, sau đó thử lại.'
          : result.error.message,
      )
      setLoading(false)
    } else {
      router.push('/admin/questions')
      router.refresh()
    }
  }

  const subtitle = isTrueFalse
    ? 'Câu hỏi nhiều mệnh đúng / sai; mỗi mệnh gắn đáp án mẫu'
    : isShort
      ? 'Câu hỏi mở, đáp án mẫu theo đoạn văn'
      : 'Câu hỏi trắc nghiệm 4 lựa chọn'

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/admin/questions">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {question ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới'}
          </h1>
          <p className="text-muted-foreground">{subtitle}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Thông tin câu hỏi</CardTitle>
          <CardDescription>Nhập nội dung theo từng dạng</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel>Môn học</FieldLabel>
                <Select
                  value={formData.subject}
                  onValueChange={(value) => setFormData({ ...formData, subject: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="math">Toán học</SelectItem>
                    <SelectItem value="physics">Vật lý</SelectItem>
                    <SelectItem value="chemistry">Hóa học</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel>Dạng câu hỏi (bậc kỹ năng)</FieldLabel>
                <Select
                  value={formData.question_type}
                  onValueChange={(value) => setFormData((prev) => ({ ...prev, question_type: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {QUESTION_TYPES.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field>
              <FieldLabel>Chủ đề</FieldLabel>
              <Input
                value={formData.topic}
                onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                placeholder="VD: Phương trình bậc hai"
                required
              />
            </Field>

            <Field>
              <FieldLabel>
                {isShort ? 'Đề bài (có thể nhiều câu / đoạn)' : isTrueFalse ? 'Tình huống / câu mẹ (tùy chọn)' : 'Nội dung câu hỏi'}
              </FieldLabel>
              <Textarea
                value={formData.question}
                onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                placeholder="Nhập nội dung câu hỏi..."
                rows={isShort ? 6 : 4}
                required
              />
            </Field>

            {isMcq && (
              <>
                <div className="space-y-4">
                  <FieldLabel>Các đáp án</FieldLabel>
                  {(['A', 'B', 'C', 'D'] as const).map((option) => (
                    <div key={option} className="flex items-center gap-3">
                      <span className="w-8 h-8 flex items-center justify-center rounded-full bg-muted font-medium">
                        {option}
                      </span>
                      <Input
                        value={formData[`option${option}` as keyof typeof formData] as string}
                        onChange={(e) => setFormData({ ...formData, [`option${option}`]: e.target.value })}
                        placeholder={`Đáp án ${option}`}
                        className="flex-1"
                        required
                      />
                    </div>
                  ))}
                </div>

                <Field>
                  <FieldLabel>Đáp án đúng</FieldLabel>
                  <Select
                    value={formData.correct_answer}
                    onValueChange={(value) => setFormData({ ...formData, correct_answer: value })}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A">A</SelectItem>
                      <SelectItem value="B">B</SelectItem>
                      <SelectItem value="C">C</SelectItem>
                      <SelectItem value="D">D</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </>
            )}

            {isTrueFalse && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <FieldLabel className="text-base">Các mệnh đúng / sai (thêm bao nhiêu cũng được)</FieldLabel>
                  <Button type="button" variant="outline" size="sm" onClick={addStatement}>
                    <Plus className="h-4 w-4 mr-1" />
                    Thêm mệnh đề
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Với mỗi mệnh, chọn đáp án mẫu <strong>Đúng</strong> hoặc <strong>Sai</strong> (có thể nhiều mệnh Đúng, nhiều mệnh Sai).
                </p>
                <div className="space-y-3">
                  {formData.tfStatements.map((row, index) => (
                    <div key={index} className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1 space-y-2">
                        <span className="text-xs font-medium text-muted-foreground">Mệnh đề {index + 1}</span>
                        <Textarea
                          value={row.content}
                          onChange={(e) => updateStatement(index, { content: e.target.value })}
                          placeholder="Nội dung mệnh đề..."
                          rows={2}
                        />
                      </div>
                      <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
                        <Select
                          value={row.is_true ? 'true' : 'false'}
                          onValueChange={(v) => updateStatement(index, { is_true: v === 'true' })}
                        >
                          <SelectTrigger className="w-[140px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="true">Mệnh Đúng</SelectItem>
                            <SelectItem value="false">Mệnh Sai</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-destructive"
                          disabled={formData.tfStatements.length <= 2}
                          onClick={() => removeStatement(index)}
                          title="Xóa mệnh đề"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isShort && (
              <Field>
                <FieldLabel>Đáp án mẫu (đoạn văn, có thể dài)</FieldLabel>
                <Textarea
                  value={formData.shortSample}
                  onChange={(e) => setFormData({ ...formData, shortSample: e.target.value })}
                  placeholder="Hướng dẫn chấm / đáp án mẫu: có thể nhiều câu, liệt kê ý, giải thích ngắn..."
                  rows={10}
                  required
                />
              </Field>
            )}

            <Field>
              <FieldLabel>Giải thích thêm (không bắt buộc)</FieldLabel>
              <Textarea
                value={formData.explanation}
                onChange={(e) => setFormData({ ...formData, explanation: e.target.value })}
                placeholder="Ghi chú cho giáo viên, gợi ý cách trình bày, v.v."
                rows={3}
              />
            </Field>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <div className="flex justify-end gap-4">
              <Button variant="outline" asChild>
                <Link href="/admin/questions">Hủy</Link>
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Lưu câu hỏi
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
