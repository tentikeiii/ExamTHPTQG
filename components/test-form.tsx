'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { ArrowLeft, Loader2, Save } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { Question, Test, Subject } from '@/lib/types'

interface TestFormProps {
  questions: Question[]
  test?: Test
}

const subjectLabels: Record<string, string> = {
  math: 'Toán học',
  physics: 'Vật lý',
  chemistry: 'Hóa học',
}

export function TestForm({ questions, test }: TestFormProps) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    title: test?.title || '',
    subject: test?.subject || 'math',
    duration_minutes: test?.duration_minutes || 90,
  })

  const [selectedQuestions, setSelectedQuestions] = useState<Set<string>>(
    new Set(test?.question_ids || [])
  )

  const filteredQuestions = questions.filter((q) => q.subject === formData.subject)

  const handleQuestionToggle = (questionId: string) => {
    setSelectedQuestions((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(questionId)) {
        newSet.delete(questionId)
      } else {
        newSet.add(questionId)
      }
      return newSet
    })
  }

  const selectAll = () => {
    setSelectedQuestions(new Set(filteredQuestions.map((q) => q.id)))
  }

  const deselectAll = () => {
    setSelectedQuestions(new Set())
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (selectedQuestions.size === 0) {
      setError('Vui lòng chọn ít nhất một câu hỏi')
      return
    }

    setLoading(true)
    setError(null)

    const data = {
      title: formData.title,
      subject: formData.subject as Subject,
      duration_minutes: formData.duration_minutes,
      question_ids: Array.from(selectedQuestions),
    }

    let result
    if (test) {
      result = await supabase
        .from('tests')
        .update(data)
        .eq('id', test.id)
    } else {
      result = await supabase.from('tests').insert(data)
    }

    if (result.error) {
      setError(result.error.message)
      setLoading(false)
    } else {
      router.push('/admin/tests')
      router.refresh()
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/admin/tests">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {test ? 'Chỉnh sửa đề thi' : 'Tạo đề thi mới'}
          </h1>
          <p className="text-muted-foreground">
            Thiết lập thông tin và chọn câu hỏi cho đề thi
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Thông tin đề thi</CardTitle>
            <CardDescription>Nhập tên và cấu hình đề thi</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field>
              <FieldLabel>Tên đề thi</FieldLabel>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="VD: Đề thi thử Toán học số 1"
                required
              />
            </Field>

            <div className="grid gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel>Môn học</FieldLabel>
                <Select
                  value={formData.subject}
                  onValueChange={(value) => {
                    setFormData({ ...formData, subject: value })
                    setSelectedQuestions(new Set())
                  }}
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
                <FieldLabel>Thời gian (phút)</FieldLabel>
                <Input
                  type="number"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) || 90 })}
                  min={1}
                  max={180}
                  required
                />
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Chọn câu hỏi</CardTitle>
                <CardDescription>
                  Đã chọn {selectedQuestions.size} / {filteredQuestions.length} câu hỏi ({subjectLabels[formData.subject]})
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={selectAll}>
                  Chọn tất cả
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={deselectAll}>
                  Bỏ chọn tất cả
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {filteredQuestions.length > 0 ? (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {filteredQuestions.map((question, index) => (
                  <label
                    key={question.id}
                    className={cn(
                      'flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors',
                      selectedQuestions.has(question.id)
                        ? 'border-primary bg-primary/5'
                        : 'hover:bg-muted'
                    )}
                  >
                    <Checkbox
                      checked={selectedQuestions.has(question.id)}
                      onCheckedChange={() => handleQuestionToggle(question.id)}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{question.topic}</p>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {question.question}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                Không có câu hỏi nào cho môn {subjectLabels[formData.subject]}
              </p>
            )}
          </CardContent>
        </Card>

        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}

        <div className="flex justify-end gap-4">
          <Button variant="outline" asChild>
            <Link href="/admin/tests">Hủy</Link>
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
                Lưu đề thi
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
