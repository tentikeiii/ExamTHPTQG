'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { ArrowLeft, Plus, Save, Trash2, Loader2, Copy } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { QuestionFormat, Subject } from '@/lib/types'
import { SUBJECT_LABELS, THPTQG_SUBJECTS } from '@/lib/types'

type TrueFalseStatement = {
  content: string
  is_true: boolean
}

interface ManualQuestion {
  id: string
  number: number
  question: string
  question_format: QuestionFormat
  optionA: string
  optionB: string
  optionC: string
  optionD: string
  statements: TrueFalseStatement[]
  sample_answer: string
  correct_answer: 'A' | 'B' | 'C' | 'D' | 'N/A'
  explanation?: string
  topic?: string
}

interface ManualTestBuilderProps {
  onSubmit?: (data: any) => Promise<void>
}

export function ManualTestBuilder({ onSubmit }: ManualTestBuilderProps) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [testInfo, setTestInfo] = useState({
    title: '',
    subject: 'math' as Subject,
    duration_minutes: 90,
  })

  const [questions, setQuestions] = useState<ManualQuestion[]>([])
  const [currentQuestion, setCurrentQuestion] = useState<Partial<ManualQuestion>>({
    number: 1,
    question_format: 'mcq',
    question: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    statements: [
      { content: '', is_true: true },
      { content: '', is_true: true },
      { content: '', is_true: true },
      { content: '', is_true: true },
    ],
    sample_answer: '',
    correct_answer: 'A',
  })

  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const formRef = useRef<HTMLDivElement>(null)

  const resetCurrentQuestion = () => ({
    number: questions.length + 2,
    question_format: 'mcq' as QuestionFormat,
    question: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    statements: [
      { content: '', is_true: true },
      { content: '', is_true: true },
      { content: '', is_true: true },
      { content: '', is_true: true },
    ],
    sample_answer: '',
    correct_answer: 'A' as const,
  })

  const validateCurrentQuestion = () => {
    if (!currentQuestion.question?.trim()) {
      return 'Vui lòng nhập nội dung câu hỏi.'
    }

    const format = currentQuestion.question_format ?? 'mcq'
    if (format === 'mcq') {
      if (!currentQuestion.optionA?.trim() || !currentQuestion.optionB?.trim() || !currentQuestion.optionC?.trim() || !currentQuestion.optionD?.trim()) {
        return 'Vui lòng điền đầy đủ câu hỏi và 4 đáp án.'
      }
      if (!['A', 'B', 'C', 'D'].includes(currentQuestion.correct_answer as string)) {
        return 'Vui lòng chọn đáp án đúng cho câu trắc nghiệm.'
      }
    }

    if (format === 'true_false') {
      const statements = currentQuestion.statements || []
      if (statements.length === 0 || statements.some((item) => !item.content.trim())) {
        return 'Vui lòng nhập đầy đủ mệnh đề đúng/sai.'
      }
    }

    if (format === 'short_answer') {
      if (!currentQuestion.sample_answer?.trim()) {
        return 'Vui lòng nhập đáp án mẫu cho câu trả lời ngắn.'
      }
    }

    return null
  }

  const addQuestion = () => {
    const validationError = validateCurrentQuestion()
    if (validationError) {
      setError(validationError)
      return
    }

    setError(null)
    const id = editingId || `q-${Date.now()}`
    const questionNumber = editingId ? (questions.find(q => q.id === editingId)?.number || 1) : questions.length + 1
    const nextQuestion = {
      ...currentQuestion,
      id,
      number: questionNumber,
      question_format: currentQuestion.question_format ?? 'mcq',
      optionA: currentQuestion.optionA ?? '',
      optionB: currentQuestion.optionB ?? '',
      optionC: currentQuestion.optionC ?? '',
      optionD: currentQuestion.optionD ?? '',
      statements: currentQuestion.statements ?? [
        { content: '', is_true: true },
        { content: '', is_true: true },
        { content: '', is_true: true },
        { content: '', is_true: true },
      ],
      sample_answer: currentQuestion.sample_answer ?? '',
      correct_answer: currentQuestion.question_format === 'mcq' ? (currentQuestion.correct_answer ?? 'A') : 'N/A',
    } as ManualQuestion

    if (editingId) {
      setQuestions(questions.map(q => q.id === editingId ? nextQuestion : q))
      setEditingId(null)
    } else {
      setQuestions([...questions, nextQuestion])
    }

    setCurrentQuestion(resetCurrentQuestion())

    if (formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const editQuestion = (id: string) => {
    const question = questions.find(q => q.id === id)
    if (question) {
      setCurrentQuestion(question)
      setEditingId(id)
    }
  }

  const deleteQuestion = (id: string) => {
    setQuestions(questions.filter(q => q.id !== id))
    setDeleteConfirm(null)
    if (editingId === id) {
      setEditingId(null)
      setCurrentQuestion(resetCurrentQuestion())
    }
  }

  const duplicateQuestion = (id: string) => {
    const question = questions.find(q => q.id === id)
    if (question) {
      const newId = `q-${Date.now()}`
      const newQuestion = { ...question, id: newId, number: questions.length + 1 }
      setQuestions([...questions, newQuestion])
      setSuccessMessage('Đã nhân bản câu hỏi')
      setTimeout(() => setSuccessMessage(null), 3000)
    }
  }

  const formatLabel = (question: ManualQuestion) => {
    if (question.question_format === 'true_false') {
      return `Đúng/Sai · ${question.statements.length} mệnh đề`
    }
    if (question.question_format === 'short_answer') {
      return 'Trả lời ngắn'
    }
    return `MCQ · ${question.correct_answer}`
  }

  const handleSaveTest = async () => {
    if (!testInfo.title) {
      setError('Vui lòng nhập tiêu đề đề thi')
      return
    }

    if (questions.length === 0) {
      setError('Vui lòng thêm ít nhất một câu hỏi')
      return
    }

    setLoading(true)
    setError(null)

    try {
      // First, save all questions to database
      const questionData = questions.map(q => {
        const base = {
          subject: testInfo.subject,
          topic: q.topic || 'Manual THPT QG',
          question: q.question,
          explanation: q.explanation || null,
          question_format: q.question_format,
          thptqg_compliant: true,
        }

        if (q.question_format === 'true_false') {
          return {
            ...base,
            options: { statements: q.statements },
            correct_answer: 'N/A',
          }
        }

        if (q.question_format === 'short_answer') {
          return {
            ...base,
            options: { sample_answer: q.sample_answer || '' },
            correct_answer: 'N/A',
          }
        }

        return {
          ...base,
          options: {
            A: q.optionA,
            B: q.optionB,
            C: q.optionC,
            D: q.optionD,
          },
          correct_answer: q.correct_answer,
        }
      })

      const { data: savedQuestions, error: questionError } = await supabase
        .from('questions')
        .insert(questionData)
        .select()

      if (questionError) throw questionError

      const questionIds = savedQuestions?.map(q => q.id) || []

      // Then save the test
      const testData = {
        title: testInfo.title,
        subject: testInfo.subject,
        duration_minutes: testInfo.duration_minutes,
        question_ids: questionIds,
        is_thptqg_format: true,
        total_questions: questions.length,
      }

      const { data: savedTest, error: testError } = await supabase
        .from('tests')
        .insert(testData)

      if (testError) throw testError

      setSuccessMessage(`✓ Tạo đề thi thành công: "${testInfo.title}" (${questions.length} câu)`)
      setTimeout(() => {
        router.push('/admin/tests')
        router.refresh()
      }, 1500)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Success Message */}
      {successMessage && (
        <div className="rounded-lg bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 p-4 text-green-700 dark:text-green-300 text-sm">
          {successMessage}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 p-4 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Test Info */}
      <Card>
        <CardHeader>
          <CardTitle>Thông tin đề thi THPT QG 2025</CardTitle>
          <CardDescription>Nhập thông tin cơ bản về đề thi</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field>
            <FieldLabel>Tiêu đề đề thi *</FieldLabel>
            <Input
              value={testInfo.title}
              onChange={(e) => setTestInfo({ ...testInfo, title: e.target.value })}
              placeholder="VD: Đề thi Toán THPT QG 2025 - Lần 1"
              className="text-sm"
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field>
              <FieldLabel>Môn học *</FieldLabel>
              <Select value={testInfo.subject} onValueChange={(val) => setTestInfo({ ...testInfo, subject: val as Subject })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {THPTQG_SUBJECTS.map((subj) => (
                    <SelectItem key={subj} value={subj}>
                      {SUBJECT_LABELS[subj]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel>Thời gian làm bài (phút)</FieldLabel>
              <Input
                type="number"
                min="30"
                max="180"
                value={testInfo.duration_minutes}
                onChange={(e) => setTestInfo({ ...testInfo, duration_minutes: Number(e.target.value) })}
                className="text-sm"
              />
            </Field>
          </div>
        </CardContent>
      </Card>

      {/* Question Editor */}
      <Card ref={formRef}>
        <CardHeader>
          <CardTitle>
            {editingId ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi'}
            {currentQuestion.number && <Badge className="ml-2">{`Câu ${currentQuestion.number}`}</Badge>}
          </CardTitle>
          <CardDescription>Thêm câu hỏi và chọn định dạng trả lời phù hợp.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field>
              <FieldLabel>Định dạng trả lời</FieldLabel>
              <Select
                value={currentQuestion.question_format || 'mcq'}
                onValueChange={(val) => setCurrentQuestion({
                  ...currentQuestion,
                  question_format: val as QuestionFormat,
                  correct_answer: val === 'mcq' ? (currentQuestion.correct_answer || 'A') : 'N/A',
                })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mcq">Trắc nghiệm 4 lựa chọn</SelectItem>
                  <SelectItem value="true_false">Đúng / Sai</SelectItem>
                  <SelectItem value="short_answer">Trả lời ngắn</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel>Chủ đề (tuỳ chọn)</FieldLabel>
              <Input
                value={currentQuestion.topic || ''}
                onChange={(e) => setCurrentQuestion({ ...currentQuestion, topic: e.target.value })}
                placeholder="VD: Hàm số, Giới hạn, Tích phân..."
                className="text-sm"
              />
            </Field>
          </div>

          <Field>
            <FieldLabel>Câu hỏi *</FieldLabel>
            <Textarea
              value={currentQuestion.question || ''}
              onChange={(e) => setCurrentQuestion({ ...currentQuestion, question: e.target.value })}
              placeholder="Nhập nội dung câu hỏi..."
              rows={3}
              className="resize-none text-sm"
            />
          </Field>

          {currentQuestion.question_format === 'mcq' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {['A', 'B', 'C', 'D'].map((letter) => (
                  <Field key={letter}>
                    <FieldLabel>Đáp án {letter} *</FieldLabel>
                    <Input
                      value={(currentQuestion[`option${letter}` as keyof ManualQuestion] as string) || ''}
                      onChange={(e) => setCurrentQuestion({ ...currentQuestion, [`option${letter}`]: e.target.value })}
                      placeholder={`Nhập đáp án ${letter}`}
                      className="text-sm"
                    />
                  </Field>
                ))}
              </div>

              <Field>
                <FieldLabel>Đáp án đúng *</FieldLabel>
                <Select
                  value={(currentQuestion.correct_answer as string) || 'A'}
                  onValueChange={(val) => setCurrentQuestion({ ...currentQuestion, correct_answer: val as 'A' | 'B' | 'C' | 'D' })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['A', 'B', 'C', 'D'].map((letter) => (
                      <SelectItem key={letter} value={letter}>
                        {letter}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </>
          )}

          {currentQuestion.question_format === 'true_false' && (
            <div className="space-y-3">
              {currentQuestion.statements?.map((statement, index) => (
                <div key={index} className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                  <Field className="sm:col-span-4">
                    <FieldLabel>{`Mệnh đề ${index + 1}`}</FieldLabel>
                    <Input
                      value={statement.content}
                      onChange={(e) => {
                        const nextStatements = [...(currentQuestion.statements || [])]
                        nextStatements[index] = { ...nextStatements[index], content: e.target.value }
                        setCurrentQuestion({ ...currentQuestion, statements: nextStatements })
                      }}
                      placeholder={`Nhập mệnh đề ${index + 1}`}
                      className="text-sm"
                    />
                  </Field>
                  <Field className="sm:col-span-2">
                    <FieldLabel>Đúng / Sai</FieldLabel>
                    <Select
                      value={statement.is_true ? 'true' : 'false'}
                      onValueChange={(val) => {
                        const nextStatements = [...(currentQuestion.statements || [])]
                        nextStatements[index] = { ...nextStatements[index], is_true: val === 'true' }
                        setCurrentQuestion({ ...currentQuestion, statements: nextStatements })
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">Đúng</SelectItem>
                        <SelectItem value="false">Sai</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
              ))}
            </div>
          )}

          {currentQuestion.question_format === 'short_answer' && (
            <Field>
              <FieldLabel>Đáp án mẫu *</FieldLabel>
              <Textarea
                value={currentQuestion.sample_answer || ''}
                onChange={(e) => setCurrentQuestion({ ...currentQuestion, sample_answer: e.target.value })}
                placeholder="Nhập đáp án mẫu hoặc gợi ý cho câu trả lời ngắn"
                rows={3}
                className="resize-none text-sm"
              />
            </Field>
          )}

          <Field>
            <FieldLabel>Giải thích (tuỳ chọn)</FieldLabel>
            <Input
              value={currentQuestion.explanation || ''}
              onChange={(e) => setCurrentQuestion({ ...currentQuestion, explanation: e.target.value })}
              placeholder="Giải thích tại sao đáp án đó đúng"
              className="text-sm"
            />
          </Field>

          <Button onClick={addQuestion} className="w-full" variant="default">
            <Plus className="w-4 h-4 mr-2" />
            {editingId ? 'Cập nhật câu hỏi' : 'Thêm câu hỏi'}
          </Button>
        </CardContent>
      </Card>

      {/* Questions List */}
      {questions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Danh sách câu hỏi ({questions.length})</CardTitle>
            <CardDescription>Xem trước và quản lý tất cả câu hỏi</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {questions.map((q) => (
                <div key={q.id} className="rounded-lg border border-border bg-card p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-foreground">
                        <span className="text-primary mr-2">Câu {q.number}:</span>
                        <span className="line-clamp-2">{q.question}</span>
                      </p>
                      {q.topic && <p className="text-xs text-muted-foreground">Chủ đề: {q.topic}</p>}
                    </div>
                    <Badge variant="secondary" className="shrink-0">
                      {formatLabel(q)}
                    </Badge>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => editQuestion(q.id)}
                      className="flex-1 text-xs h-8"
                    >
                      Sửa
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => duplicateQuestion(q.id)}
                      className="text-xs h-8 px-2"
                      title="Nhân bản câu hỏi"
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-8 px-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                      onClick={() => setDeleteConfirm(q.id)}
                      title="Xoá câu hỏi"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      {questions.length > 0 && (
        <div className="flex gap-3">
          <Button
            onClick={handleSaveTest}
            disabled={loading || !testInfo.title}
            className="flex-1"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Đang lưu...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Lưu đề thi ({questions.length} câu)
              </>
            )}
          </Button>
          <Button variant="outline" asChild>
            <Link href="/admin/tests">Hủy</Link>
          </Button>
        </div>
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={(open) => !open && setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogTitle>Xoá câu hỏi?</AlertDialogTitle>
          <AlertDialogDescription>
            Hành động này không thể hoàn tác. Câu hỏi sẽ bị xoá vĩnh viễn.
          </AlertDialogDescription>
          <div className="flex gap-2 justify-end">
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteQuestion(deleteConfirm!)}
              className="bg-red-600 hover:bg-red-700"
            >
              Xoá
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
