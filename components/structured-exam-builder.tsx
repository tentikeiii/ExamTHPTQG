'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

type Subject = 'math' | 'physics' | 'chemistry'
type Choice = 'A' | 'B' | 'C' | 'D'

interface Part1Question {
  content: string
  options: Record<Choice, string>
  correct: Choice
}

interface Part2Question {
  content: string
  statements: Array<{ content: string; correct: boolean }>
}

interface Part3Question {
  content: string
  answer: string
}

interface ExamData {
  title: string
  subject: Subject
  duration: number
  part1: Part1Question[]
  part2: Part2Question[]
  part3: Part3Question[]
}

interface Config {
  label: string
  duration: number
  part1Count: number
  part2Count: number
  part3Count: number
  part3Point: number
}

interface StructureOptions {
  part1Count: number
  part2Count: number
  part3Count: number
}

const CONFIG: Record<Subject, Config> = {
  math: {
    label: 'TOÁN',
    duration: 90,
    part1Count: 12,
    part2Count: 4,
    part3Count: 6,
    part3Point: 0.5,
  },
  physics: {
    label: 'VẬT LÝ',
    duration: 50,
    part1Count: 18,
    part2Count: 4,
    part3Count: 6,
    part3Point: 0.25,
  },
  chemistry: {
    label: 'HÓA HỌC',
    duration: 50,
    part1Count: 18,
    part2Count: 4,
    part3Count: 6,
    part3Point: 0.25,
  },
}

function buildExam(subject: Subject, options?: Partial<StructureOptions>): ExamData {
  const cfg = CONFIG[subject]
  const part1Count = options?.part1Count ?? cfg.part1Count
  const part2Count = options?.part2Count ?? cfg.part2Count
  const part3Count = options?.part3Count ?? cfg.part3Count

  return {
    title: `Đề thi ${cfg.label}`,
    subject,
    duration: cfg.duration,
    part1: Array.from({ length: part1Count }, () => ({
      content: '',
      options: { A: '', B: '', C: '', D: '' },
      correct: 'A',
    })),
    part2: Array.from({ length: part2Count }, () => ({
      content: '',
      statements: Array.from({ length: 4 }, () => ({ content: '', correct: true })),
    })),
    part3: Array.from({ length: part3Count }, () => ({
      content: '',
      answer: '',
    })),
  }
}

export function StructuredExamBuilder() {
  const router = useRouter()
  const supabase = createClient()
  const [exam, setExam] = useState<ExamData>(() => buildExam('math'))
  const [saving, setSaving] = useState(false)
  const [buildingPart, setBuildingPart] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [customStructure, setCustomStructure] = useState<StructureOptions>({
    part1Count: CONFIG.math.part1Count,
    part2Count: CONFIG.math.part2Count,
    part3Count: CONFIG.math.part3Count,
  })

  const cfg = CONFIG[exam.subject]
  const structure = customStructure

  const resizeArray = <T,>(arr: T[], size: number, create: () => T) => {
    if (size <= 0) return []
    if (arr.length === size) return arr
    if (arr.length > size) return arr.slice(0, size)
    return [...arr, ...Array.from({ length: size - arr.length }, () => create())]
  }

  const adminSummary = useMemo(() => {
    const part1Complete = exam.part1.filter((q) =>
      q.content.trim() &&
      q.options.A.trim() &&
      q.options.B.trim() &&
      q.options.C.trim() &&
      q.options.D.trim()
    ).length

    const part2Complete = exam.part2.filter((q) =>
      q.content.trim() &&
      q.statements.every((s) => s.content.trim())
    ).length

    const part3Complete = exam.part3.filter((q) => q.content.trim() && q.answer.trim()).length

    return {
      part1Complete,
      part2Complete,
      part3Complete,
      totalComplete: part1Complete + part2Complete + part3Complete,
      totalExpected: structure.part1Count + structure.part2Count + structure.part3Count,
    }
  }, [exam, structure])

  const validateExam = () => {
    if (!exam.title.trim()) {
      return 'Vui lòng nhập tiêu đề đề thi.'
    }

    for (let i = 0; i < exam.part1.length; i += 1) {
      const q = exam.part1[i]
      if (!q.content.trim() || !q.options.A.trim() || !q.options.B.trim() || !q.options.C.trim() || !q.options.D.trim()) {
        return `PHẦN I - Câu ${i + 1} chưa nhập đủ nội dung và 4 đáp án.`
      }
    }

    for (let i = 0; i < exam.part2.length; i += 1) {
      const q = exam.part2[i]
      if (!q.content.trim()) return `PHẦN II - Câu ${i + 1} chưa nhập nội dung câu hỏi.`
      for (let j = 0; j < q.statements.length; j += 1) {
        if (!q.statements[j].content.trim()) return `PHẦN II - Câu ${i + 1}, ý ${String.fromCharCode(97 + j)} chưa nhập nội dung.`
      }
    }

    for (let i = 0; i < exam.part3.length; i += 1) {
      const q = exam.part3[i]
      if (!q.content.trim() || !q.answer.trim()) {
        return `PHẦN III - Câu ${i + 1} cần đủ đề bài và đáp án.`
      }
    }

    return null
  }

  const handleSubjectChange = (subject: Subject) => {
    const nextDefault = CONFIG[subject]
    const nextStructure = {
      part1Count: nextDefault.part1Count,
      part2Count: nextDefault.part2Count,
      part3Count: nextDefault.part3Count,
    }
    const nextExam = buildExam(subject, nextStructure)
    setCustomStructure(nextStructure)
    setExam(nextExam)
    setError(null)
    setSuccess(null)
  }

  const resetAll = () => {
    const nextExam = buildExam(exam.subject, structure)
    setExam(nextExam)
    setError(null)
    setSuccess(null)
  }

  const SOURCE_META: Record<'bank' | 'ai', string> = {
  bank: 'internal_bank',
  ai: 'trusted_web',
}

const handleBuildPart = async (part: 'part1' | 'part2' | 'part3', mode: 'bank' | 'ai') => {
    setBuildingPart(`${part}-${mode}`)
    setError(null)
    setSuccess(null)

    try {
      const response = await fetch('/api/admin/generate-structured-exam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: exam.subject,
          title: exam.title || `Đề thi ${cfg.label}`,
          duration: exam.duration,
          part,
          mode,
          source: SOURCE_META[mode],
          partCount:
            part === 'part1'
              ? structure.part1Count
              : part === 'part2'
                ? structure.part2Count
                : structure.part3Count,
        }),
      })

      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error || 'Không thể tạo nội dung đề tự động.')
      }

      if (part === 'part1') {
        setExam((prev) => ({ ...prev, part1: result.data }))
      }
      if (part === 'part2') {
        setExam((prev) => ({ ...prev, part2: result.data }))
      }
      if (part === 'part3') {
        setExam((prev) => ({ ...prev, part3: result.data }))
      }

      setSuccess(
        mode === 'bank'
          ? `Đã tạo ${part.toUpperCase()} từ ngân hàng câu hỏi nội bộ.`
          : `AI đã soạn ${part.toUpperCase()} từ nguồn web uy tín.`,
      )
    } catch (err) {
      setError((err as Error).message || 'Đã có lỗi khi tạo đề tự động.')
    } finally {
      setBuildingPart(null)
    }
  }

  const handleSaveToSupabase = async () => {
    const validationError = validateExam()
    if (validationError) {
      setError(validationError)
      setSuccess(null)
      return
    }

    setSaving(true)
    setError(null)
    setSuccess(null)

    try {
      const part1Questions = exam.part1.map((q, idx) => ({
        subject: exam.subject,
        topic: `${exam.title} - PHẦN I`,
        question: q.content,
        options: q.options,
        correct_answer: q.correct,
        explanation: `Câu ${idx + 1} | Đề cấu trúc của admin`,
        thptqg_compliant: true,
      }))

      const { data: insertedQuestions, error: questionsError } = await supabase
        .from('questions')
        .insert(part1Questions)
        .select('id')

      if (questionsError) throw questionsError

      const questionIds = (insertedQuestions || []).map((item) => item.id)

      const { data: testInserted, error: testError } = await supabase
        .from('tests')
        .insert({
          title: exam.title,
          subject: exam.subject,
          duration_minutes: exam.duration,
          question_ids: questionIds,
          is_thptqg_format: true,
          total_questions: structure.part1Count + structure.part2Count + structure.part3Count,
        })
        .select('id')
        .single()

      if (testError) throw testError

      setSuccess(`Đã tạo đề thành công. Mã đề: ${testInserted?.id ?? 'N/A'}.`)
      router.refresh()
    } catch (err) {
      setError((err as Error).message || 'Có lỗi khi lưu dữ liệu lên Supabase.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Cấu hình đề thi</CardTitle>
          <CardDescription>Giao diện quản trị dành cho giáo viên tạo đề và lưu lên hệ thống.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <p className="text-sm font-medium">Môn thi</p>
              <Select value={exam.subject} onValueChange={(value) => handleSubjectChange(value as Subject)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="math">TOÁN</SelectItem>
                  <SelectItem value="physics">VẬT LÝ</SelectItem>
                  <SelectItem value="chemistry">HÓA HỌC</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Tiêu đề đề</p>
              <Input
                value={exam.title}
                onChange={(e) => setExam((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Nhập tiêu đề đề thi"
              />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Thời gian làm bài (phút)</p>
              <Input
                type="number"
                value={exam.duration}
                onChange={(e) => setExam((prev) => ({ ...prev, duration: Number(e.target.value) || cfg.duration }))}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <p className="text-sm font-medium">Số câu phần I</p>
              <Input
                type="number"
                min={1}
                value={structure.part1Count}
                onChange={(e) => {
                  const value = Math.max(1, Number(e.target.value) || 1)
                  setCustomStructure((prev) => ({ ...prev, part1Count: value }))
                  setExam((prev) => ({
                    ...prev,
                    part1: resizeArray(prev.part1, value, () => ({
                      content: '',
                      options: { A: '', B: '', C: '', D: '' },
                      correct: 'A',
                    })),
                  }))
                }}
              />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Số câu phần II</p>
              <Input
                type="number"
                min={1}
                value={structure.part2Count}
                onChange={(e) => {
                  const value = Math.max(1, Number(e.target.value) || 1)
                  setCustomStructure((prev) => ({ ...prev, part2Count: value }))
                  setExam((prev) => ({
                    ...prev,
                    part2: resizeArray(prev.part2, value, () => ({
                      content: '',
                      statements: Array.from({ length: 4 }, () => ({ content: '', correct: true })),
                    })),
                  }))
                }}
              />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Số câu phần III</p>
              <Input
                type="number"
                min={1}
                value={structure.part3Count}
                onChange={(e) => {
                  const value = Math.max(1, Number(e.target.value) || 1)
                  setCustomStructure((prev) => ({ ...prev, part3Count: value }))
                  setExam((prev) => ({
                    ...prev,
                    part3: resizeArray(prev.part3, value, () => ({
                      content: '',
                      answer: '',
                    })),
                  }))
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">PHẦN I: {adminSummary.part1Complete}/{structure.part1Count}</Badge>
            <Badge variant="secondary">PHẦN II: {adminSummary.part2Complete}/{structure.part2Count}</Badge>
            <Badge variant="secondary">PHẦN III: {adminSummary.part3Complete}/{structure.part3Count}</Badge>
            <Badge>{adminSummary.totalComplete}/{adminSummary.totalExpected} mục đã nhập đủ</Badge>
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {success}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={handleSaveToSupabase} disabled={saving}>
              {saving ? 'Đang lưu...' : 'Xác nhận tạo đề và lưu lên Supabase'}
            </Button>
            <Button type="button" variant="outline" onClick={resetAll}>
              Xóa trắng toàn bộ form
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link href="/admin/tests">Về danh sách đề</Link>
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Ghi chú: hệ thống thi online hiện dùng cấu trúc trắc nghiệm 4 lựa chọn. Khi lưu đề, phần I được lưu thành câu hỏi để thi trực tuyến; phần II-III vẫn được giữ trong form quản trị để biên soạn đề chuẩn.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>PHẦN I - Trắc nghiệm 4 lựa chọn ({structure.part1Count} câu)</CardTitle>
              <CardDescription>Mỗi câu 0,25 điểm, chỉ chọn 1 đáp án</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={Boolean(buildingPart)}
                onClick={() => handleBuildPart('part1', 'bank')}
              >
                {buildingPart === 'part1-bank' ? 'Đang tạo...' : 'Ngân hàng nội bộ'}
              </Button>
              <Button type="button" size="sm" disabled={Boolean(buildingPart)} onClick={() => handleBuildPart('part1', 'ai')}>
                {buildingPart === 'part1-ai' ? 'AI đang soạn...' : 'AI soạn từ web'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {exam.part1.map((q, index) => (
            <div key={`p1-${index}`} className="rounded-lg border p-4 space-y-3">
              <p className="font-medium">Câu {index + 1}</p>
              <Textarea
                value={q.content}
                onChange={(e) =>
                  setExam((prev) => {
                    const next = [...prev.part1]
                    next[index] = { ...next[index], content: e.target.value }
                    return { ...prev, part1: next }
                  })
                }
                placeholder="Nội dung câu hỏi"
              />
              <div className="grid gap-2 md:grid-cols-2">
                {(['A', 'B', 'C', 'D'] as Choice[]).map((opt) => (
                  <Input
                    key={`${index}-${opt}`}
                    value={q.options[opt]}
                    onChange={(e) =>
                      setExam((prev) => {
                        const next = [...prev.part1]
                        next[index] = {
                          ...next[index],
                          options: { ...next[index].options, [opt]: e.target.value },
                        }
                        return { ...prev, part1: next }
                      })
                    }
                    placeholder={`Đáp án ${opt}`}
                  />
                ))}
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Đáp án đúng</p>
                <Select
                  value={q.correct}
                  onValueChange={(value) =>
                    setExam((prev) => {
                      const next = [...prev.part1]
                      next[index] = { ...next[index], correct: value as Choice }
                      return { ...prev, part1: next }
                    })
                  }
                >
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A">A</SelectItem>
                    <SelectItem value="B">B</SelectItem>
                    <SelectItem value="C">C</SelectItem>
                    <SelectItem value="D">D</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>PHẦN II - Đúng/Sai ({structure.part2Count} câu)</CardTitle>
              <CardDescription>Mỗi câu gồm 4 ý a,b,c,d và chấm theo số ý đúng</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={Boolean(buildingPart)}
                onClick={() => handleBuildPart('part2', 'bank')}
              >
                {buildingPart === 'part2-bank' ? 'Đang tạo...' : 'Ngân hàng nội bộ'}
              </Button>
              <Button type="button" size="sm" disabled={Boolean(buildingPart)} onClick={() => handleBuildPart('part2', 'ai')}>
                {buildingPart === 'part2-ai' ? 'AI đang soạn...' : 'AI soạn từ web'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {exam.part2.map((q, qIndex) => (
            <div key={`p2-${qIndex}`} className="rounded-lg border p-4 space-y-3">
              <p className="font-medium">Câu {qIndex + 1}</p>
              <Textarea
                value={q.content}
                onChange={(e) =>
                  setExam((prev) => {
                    const next = [...prev.part2]
                    next[qIndex] = { ...next[qIndex], content: e.target.value }
                    return { ...prev, part2: next }
                  })
                }
                placeholder="Nội dung câu hỏi"
              />
              {q.statements.map((statement, sIndex) => (
                <div key={`p2-${qIndex}-${sIndex}`} className="rounded border p-3 space-y-2">
                  <Input
                    value={statement.content}
                    onChange={(e) =>
                      setExam((prev) => {
                        const next = [...prev.part2]
                        const statements = [...next[qIndex].statements]
                        statements[sIndex] = { ...statements[sIndex], content: e.target.value }
                        next[qIndex] = { ...next[qIndex], statements }
                        return { ...prev, part2: next }
                      })
                    }
                    placeholder={`Ý ${String.fromCharCode(97 + sIndex)})`}
                  />
                  <Select
                    value={statement.correct ? 'true' : 'false'}
                    onValueChange={(value) =>
                      setExam((prev) => {
                        const next = [...prev.part2]
                        const statements = [...next[qIndex].statements]
                        statements[sIndex] = { ...statements[sIndex], correct: value === 'true' }
                        next[qIndex] = { ...next[qIndex], statements }
                        return { ...prev, part2: next }
                      })
                    }
                  >
                    <SelectTrigger className="w-44">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Đáp án đúng: Đúng</SelectItem>
                      <SelectItem value="false">Đáp án đúng: Sai</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>PHẦN III - Trả lời ngắn ({structure.part3Count} câu)</CardTitle>
              <CardDescription>Mỗi câu {cfg.part3Point} điểm</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={Boolean(buildingPart)}
                onClick={() => handleBuildPart('part3', 'bank')}
              >
                {buildingPart === 'part3-bank' ? 'Đang tạo...' : 'Ngân hàng nội bộ'}
              </Button>
              <Button type="button" size="sm" disabled={Boolean(buildingPart)} onClick={() => handleBuildPart('part3', 'ai')}>
                {buildingPart === 'part3-ai' ? 'AI đang soạn...' : 'AI soạn từ web'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {exam.part3.map((q, index) => (
            <div key={`p3-${index}`} className="rounded-lg border p-4 space-y-3">
              <p className="font-medium">Câu {index + 1}</p>
              <Textarea
                value={q.content}
                onChange={(e) =>
                  setExam((prev) => {
                    const next = [...prev.part3]
                    next[index] = { ...next[index], content: e.target.value }
                    return { ...prev, part3: next }
                  })
                }
                placeholder="Nội dung câu trả lời ngắn"
              />
              <Input
                value={q.answer}
                onChange={(e) =>
                  setExam((prev) => {
                    const next = [...prev.part3]
                    next[index] = { ...next[index], answer: e.target.value }
                    return { ...prev, part3: next }
                  })
                }
                placeholder="Đáp án đúng"
              />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
