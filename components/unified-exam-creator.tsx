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
import { UploadCloud, Plus, Save, Trash2, Loader2, FileText, CheckCircle, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Subject, QuestionFormat, QuestionOptions, McqOptions, TrueFalseOptions, ShortAnswerOptions } from '@/lib/types'
import { SUBJECT_LABELS, THPTQG_SUBJECTS } from '@/lib/types'

interface ParsedQuestion {
  number: number
  question: string
  format: QuestionFormat
  options: QuestionOptions
  correct_answer: string
  explanation?: string
}

interface ExamFormData {
  title: string
  subject: Subject
  duration_minutes: number
  questions: ManualQuestion[]
  uploadedFile?: File
  uploadedFileName?: string
}

export function UnifiedExamCreator() {
  const router = useRouter()
  const supabase = createClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [examData, setExamData] = useState<ExamFormData>({
    title: '',
    subject: 'math',
    duration_minutes: 90,
    questions: [],
  })

  const [currentQuestion, setCurrentQuestion] = useState<Partial<ManualQuestion>>({
    number: 1,
    question: '',
    format: 'mcq',
    options: {
      A: '',
      B: '',
      C: '',
      D: '',
    } as McqOptions,
    correct_answer: 'A',
  })

  const [editingId, setEditingId] = useState<string | null>(null)
  const [parsedQuestions, setParsedQuestions] = useState<ParsedQuestion[]>([])
  const [isParsing, setIsParsing] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const addQuestion = () => {
    if (!currentQuestion.question) {
      setError('Vui lòng nhập nội dung câu hỏi')
      return
    }

    // Validate based on format
    if (currentQuestion.format === 'mcq') {
      const mcqOptions = currentQuestion.options as McqOptions
      if (!mcqOptions.A || !mcqOptions.B || !mcqOptions.C || !mcqOptions.D) {
        setError('Vui lòng điền đầy đủ 4 đáp án A, B, C, D')
        return
      }
    } else if (currentQuestion.format === 'true_false') {
      const tfOptions = currentQuestion.options as TrueFalseOptions
      if (!tfOptions.statements || tfOptions.statements.length === 0) {
        setError('Vui lòng thêm ít nhất một mệnh đề đúng/sai')
        return
      }
      // For true_false, correct_answer should be a string representing which statements are true
      const correctAnswers = tfOptions.statements.map((_, index) => currentQuestion.correct_answer?.includes((index + 1).toString()) ? '1' : '0').join('')
      currentQuestion.correct_answer = correctAnswers
    } else if (currentQuestion.format === 'short_answer') {
      const saOptions = currentQuestion.options as ShortAnswerOptions
      if (!saOptions.sample_answer) {
        setError('Vui lòng nhập đáp án mẫu')
        return
      }
    }

    setError(null)
    const id = editingId || `q-${Date.now()}`
    const questionNumber = editingId ? (examData.questions.find(q => q.id === editingId)?.number || 1) : examData.questions.length + 1

    if (editingId) {
      setExamData(prev => ({
        ...prev,
        questions: prev.questions.map(q =>
          q.id === editingId
            ? { ...currentQuestion, id, number: questionNumber } as ManualQuestion
            : q
        )
      }))
      setEditingId(null)
    } else {
      setExamData(prev => ({
        ...prev,
        questions: [...prev.questions, {
          ...currentQuestion,
          id,
          number: questionNumber
        } as ManualQuestion]
      }))
    }

    setCurrentQuestion({
      number: examData.questions.length + 2,
      question: '',
      format: 'mcq',
      options: {
        A: '',
        B: '',
        C: '',
        D: '',
      } as McqOptions,
      correct_answer: 'A',
    })
  }

  const editQuestion = (id: string) => {
    const question = examData.questions.find(q => q.id === id)
    if (question) {
      setCurrentQuestion({
        ...question,
        number: question.number,
      })
      setEditingId(id)
    }
  }

  const deleteQuestion = (id: string) => {
    setExamData(prev => ({
      ...prev,
      questions: prev.questions.filter(q => q.id !== id)
    }))
    setDeleteConfirm(null)
    if (editingId === id) {
      setEditingId(null)
      setCurrentQuestion({
        number: 1,
        question: '',
        format: 'mcq',
        options: {
          A: '',
          B: '',
          C: '',
          D: '',
        } as McqOptions,
        correct_answer: 'A',
      })
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setExamData(prev => ({
      ...prev,
      uploadedFile: file,
      uploadedFileName: file.name,
    }))

    // Parse the file to extract questions
    setIsParsing(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/admin/parse-exam-file', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Lỗi phân tích file')
      }

      setParsedQuestions(result.questions)
      setSuccessMessage(`✓ Đã phân tích thành công ${result.totalQuestions} câu hỏi từ file`)

    } catch (err) {
      setError((err as Error).message)
      setParsedQuestions([])
    } finally {
      setIsParsing(false)
    }
  }

  const removeFile = () => {
    setExamData(prev => ({
      ...prev,
      uploadedFile: undefined,
      uploadedFileName: undefined,
    }))
    setParsedQuestions([])
    if (fileRef.current) {
      fileRef.current.value = ''
    }
  }

  const validateExam = () => {
    if (!examData.title.trim()) {
      return 'Vui lòng nhập tiêu đề đề thi.'
    }
    if (examData.questions.length === 0 && parsedQuestions.length === 0 && !examData.uploadedFile) {
      return 'Vui lòng thêm ít nhất một câu hỏi thủ công, upload file đề thi, hoặc import từ file đã parse.'
    }
    return null
  }

  const handleSubmitExam = async () => {
    const validationError = validateExam()
    if (validationError) {
      setError(validationError)
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Auto-import parsed questions if any
      let finalQuestions = [...examData.questions]
      if (parsedQuestions.length > 0) {
        const importedQuestions = parsedQuestions.map((pq, index) => ({
          id: `parsed-q-${Date.now()}-${index}`,
          number: finalQuestions.length + index + 1,
          question: pq.question,
          format: pq.format,
          options: pq.options,
          correct_answer: pq.correct_answer,
          explanation: pq.explanation,
        }))
        finalQuestions = [...finalQuestions, ...importedQuestions]
      }

      // Upload file if exists
      let fileUrl = null
      if (examData.uploadedFile) {
        const uploadForm = new FormData()
        uploadForm.append('file', examData.uploadedFile)
        uploadForm.append('year', String(new Date().getFullYear()))
        const uploadRes = await fetch('/api/admin/materials/upload', {
          method: 'POST',
          body: uploadForm,
        })
        const uploadPayload = await uploadRes.json().catch(() => ({}))
        if (!uploadRes.ok) {
          throw new Error(uploadPayload.error || 'Upload file thất bại.')
        }
        fileUrl = uploadPayload.url
      }

      // Save questions to database
      const questionData = finalQuestions.map(q => ({
        subject: examData.subject,
        topic: 'Manual THPT QG',
        question: q.question,
        options: q.options,
        question_format: q.format,
        correct_answer: q.correct_answer,
        explanation: q.explanation || null,
        thptqg_compliant: true,
      }))

      const { data: savedQuestions, error: questionError } = await supabase
        .from('questions')
        .insert(questionData)
        .select()

      if (questionError) throw questionError

      const questionIds = savedQuestions?.map(q => q.id) || []

      // Save the test
      const testData = {
        title: examData.title,
        subject: examData.subject,
        duration_minutes: examData.duration_minutes,
        question_ids: questionIds,
        is_thptqg_format: true,
        total_questions: finalQuestions.length,
        uploaded_file_url: fileUrl,
        uploaded_file_name: examData.uploadedFileName,
      }

      const { data: savedTest, error: testError } = await supabase
        .from('tests')
        .insert(testData)

      if (testError) throw testError

      setSuccessMessage(`✓ Tạo đề thi thành công: "${examData.title}" (${finalQuestions.length} câu)`)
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

      {/* Thông tin chung */}
      <Card>
        <CardHeader>
          <CardTitle>Thông tin đề thi</CardTitle>
          <CardDescription>Nhập thông tin cơ bản về đề thi</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field>
            <FieldLabel>Tiêu đề đề thi *</FieldLabel>
            <Input
              value={examData.title}
              onChange={(e) => setExamData({ ...examData, title: e.target.value })}
              placeholder="VD: Đề thi Toán THPT QG 2025 - Lần 1"
              className="text-sm"
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field>
              <FieldLabel>Môn học *</FieldLabel>
              <Select value={examData.subject} onValueChange={(val) => setExamData({ ...examData, subject: val as Subject })}>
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
                value={examData.duration_minutes}
                onChange={(e) => setExamData({ ...examData, duration_minutes: Number(e.target.value) })}
                className="text-sm"
              />
            </Field>
          </div>
        </CardContent>
      </Card>

      {/* Khu câu hỏi duy nhất */}
      <Card>
        <CardHeader>
          <CardTitle>Câu hỏi</CardTitle>
          <CardDescription>
            Nhập câu hỏi thủ công hoặc upload file đề thi (PDF/Word). Upload file sẽ thay thế việc nhập thủ công.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Upload file section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-2"
              >
                <UploadCloud className="w-4 h-4" />
                Upload đề từ file (PDF/Word)
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            {examData.uploadedFileName && (
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <FileText className="w-5 h-5 text-muted-foreground" />
                <div className="flex-1">
                  <span className="text-sm font-medium">{examData.uploadedFileName}</span>
                  {parsedQuestions.length > 0 && (
                    <div className="text-xs text-muted-foreground mt-1">
                      Đã phân tích: {parsedQuestions.length} câu hỏi
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  {parsedQuestions.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const importedQuestions = parsedQuestions.map((pq, index) => ({
                          id: `parsed-q-${Date.now()}-${index}`,
                          number: examData.questions.length + index + 1,
                          question: pq.question,
                          format: pq.format,
                          options: pq.options,
                          correct_answer: pq.correct_answer,
                          explanation: pq.explanation,
                        }))
                        setExamData(prev => ({
                          ...prev,
                          questions: [...prev.questions, ...importedQuestions]
                        }))
                        setParsedQuestions([])
                        setSuccessMessage(`✓ Đã import ${importedQuestions.length} câu hỏi từ file`)
                      }}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Import câu hỏi
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={removeFile}
                    className="text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}

            {isParsing && (
              <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                <span className="text-sm">Đang phân tích file...</span>
              </div>
            )}

            {/* Parsed Questions Preview */}
            {parsedQuestions.length > 0 && (
              <div className="border-t pt-6">
                <h3 className="text-sm font-medium mb-4">Câu hỏi đã phân tích từ file ({parsedQuestions.length})</h3>
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {parsedQuestions.map((pq, index) => (
                    <div key={index} className="rounded-lg border border-border bg-card p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-foreground">
                            <span className="text-primary mr-2">Câu {pq.number}:</span>
                            <span className="line-clamp-2">{pq.question}</span>
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {pq.format === 'mcq' ? 'Trắc nghiệm' :
                               pq.format === 'true_false' ? 'Đúng/Sai' : 'Tự luận'}
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              ✓ {pq.correct_answer}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      {/* Show options based on format */}
                      {pq.format === 'mcq' && (
                        <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                          {(pq.options as McqOptions).A && <div>A: {(pq.options as McqOptions).A}</div>}
                          {(pq.options as McqOptions).B && <div>B: {(pq.options as McqOptions).B}</div>}
                          {(pq.options as McqOptions).C && <div>C: {(pq.options as McqOptions).C}</div>}
                          {(pq.options as McqOptions).D && <div>D: {(pq.options as McqOptions).D}</div>}
                        </div>
                      )}

                      {pq.format === 'true_false' && (
                        <div className="space-y-1 text-xs text-muted-foreground">
                          {(pq.options as TrueFalseOptions).statements?.map((stmt, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <span>{idx + 1}. {stmt.content}</span>
                              <Badge variant={stmt.is_true ? "default" : "secondary"} className="text-xs">
                                {stmt.is_true ? 'Đúng' : 'Sai'}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      )}

                      {pq.format === 'short_answer' && (
                        <div className="text-xs text-muted-foreground">
                          <strong>Đáp án mẫu:</strong> {(pq.options as ShortAnswerOptions).sample_answer}
                        </div>
                      )}

                      {pq.explanation && (
                        <div className="text-xs text-muted-foreground mt-2 p-2 bg-muted rounded">
                          <strong>Giải thích:</strong> {pq.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Manual input section - only show if no file uploaded */}
          {!examData.uploadedFile && (
            <>
              <div className="border-t pt-6">
                <h3 className="text-sm font-medium mb-4">Nhập câu hỏi thủ công</h3>

                <div className="space-y-4">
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

                  <Field>
                    <FieldLabel>Dạng câu hỏi *</FieldLabel>
                    <Select
                      value={currentQuestion.format || 'mcq'}
                      onValueChange={(val: QuestionFormat) => {
                        let newOptions: QuestionOptions
                        let newCorrectAnswer: string = 'A'

                        switch (val) {
                          case 'mcq':
                            newOptions = { A: '', B: '', C: '', D: '' } as McqOptions
                            newCorrectAnswer = 'A'
                            break
                          case 'true_false':
                            newOptions = { statements: [] } as TrueFalseOptions
                            newCorrectAnswer = ''
                            break
                          case 'short_answer':
                            newOptions = { sample_answer: '' } as ShortAnswerOptions
                            newCorrectAnswer = 'N/A'
                            break
                        }

                        setCurrentQuestion({
                          ...currentQuestion,
                          format: val,
                          options: newOptions,
                          correct_answer: newCorrectAnswer
                        })
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mcq">Trắc nghiệm 4 lựa chọn</SelectItem>
                        <SelectItem value="true_false">Đúng/Sai từng phần</SelectItem>
                        <SelectItem value="short_answer">Tự luận ngắn</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>

                  {/* MCQ Options */}
                  {currentQuestion.format === 'mcq' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {['A', 'B', 'C', 'D'].map((letter) => (
                        <Field key={letter}>
                          <FieldLabel>Đáp án {letter} *</FieldLabel>
                          <Input
                            value={(currentQuestion.options as McqOptions)?.[letter as keyof McqOptions] || ''}
                            onChange={(e) => {
                              const mcqOptions = currentQuestion.options as McqOptions
                              setCurrentQuestion({
                                ...currentQuestion,
                                options: {
                                  ...mcqOptions,
                                  [letter]: e.target.value
                                } as McqOptions
                              })
                            }}
                            placeholder={`Nhập đáp án ${letter}`}
                            className="text-sm"
                          />
                        </Field>
                      ))}
                    </div>
                  )}

                  {/* True/False Options */}
                  {currentQuestion.format === 'true_false' && (
                    <div className="space-y-3">
                      <FieldLabel>Mệnh đề đúng/sai *</FieldLabel>
                      {(currentQuestion.options as TrueFalseOptions)?.statements?.map((statement, index) => (
                        <div key={index} className="flex items-center gap-3 p-3 border rounded-lg">
                          <div className="flex-1">
                            <Input
                              value={statement.content}
                              onChange={(e) => {
                                const tfOptions = currentQuestion.options as TrueFalseOptions
                                const newStatements = [...tfOptions.statements]
                                newStatements[index] = { ...newStatements[index], content: e.target.value }
                                setCurrentQuestion({
                                  ...currentQuestion,
                                  options: { statements: newStatements } as TrueFalseOptions
                                })
                              }}
                              placeholder={`Mệnh đề ${index + 1}`}
                              className="text-sm"
                            />
                          </div>
                          <Select
                            value={statement.is_true ? 'true' : 'false'}
                            onValueChange={(val) => {
                              const tfOptions = currentQuestion.options as TrueFalseOptions
                              const newStatements = [...tfOptions.statements]
                              newStatements[index] = { ...newStatements[index], is_true: val === 'true' }
                              setCurrentQuestion({
                                ...currentQuestion,
                                options: { statements: newStatements } as TrueFalseOptions
                              })
                            }}
                          >
                            <SelectTrigger className="w-24">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="true">Đúng</SelectItem>
                              <SelectItem value="false">Sai</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const tfOptions = currentQuestion.options as TrueFalseOptions
                              const newStatements = tfOptions.statements.filter((_, i) => i !== index)
                              setCurrentQuestion({
                                ...currentQuestion,
                                options: { statements: newStatements } as TrueFalseOptions
                              })
                            }}
                            className="text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const tfOptions = currentQuestion.options as TrueFalseOptions
                          const newStatements = [...(tfOptions.statements || []), { content: '', is_true: true }]
                          setCurrentQuestion({
                            ...currentQuestion,
                            options: { statements: newStatements } as TrueFalseOptions
                          })
                        }}
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Thêm mệnh đề
                      </Button>
                    </div>
                  )}

                  {/* Short Answer Options */}
                  {currentQuestion.format === 'short_answer' && (
                    <Field>
                      <FieldLabel>Đáp án mẫu *</FieldLabel>
                      <Textarea
                        value={(currentQuestion.options as ShortAnswerOptions)?.sample_answer || ''}
                        onChange={(e) => {
                          const saOptions = currentQuestion.options as ShortAnswerOptions
                          setCurrentQuestion({
                            ...currentQuestion,
                            options: {
                              ...saOptions,
                              sample_answer: e.target.value
                            } as ShortAnswerOptions
                          })
                        }}
                        placeholder="Nhập đáp án mẫu cho câu hỏi tự luận..."
                        rows={3}
                        className="resize-none text-sm"
                      />
                    </Field>
                  )}

                  {/* Correct Answer Selection */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {currentQuestion.format === 'mcq' && (
                      <Field>
                        <FieldLabel>Đáp án đúng *</FieldLabel>
                        <Select
                          value={currentQuestion.correct_answer}
                          onValueChange={(val) => setCurrentQuestion({ ...currentQuestion, correct_answer: val })}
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
                    )}

                    {currentQuestion.format === 'true_false' && (
                      <Field>
                        <FieldLabel>Đáp án đúng *</FieldLabel>
                        <div className="text-sm text-muted-foreground">
                          Được xác định từ các mệnh đề đúng/sai ở trên
                        </div>
                      </Field>
                    )}

                    {currentQuestion.format === 'short_answer' && (
                      <Field>
                        <FieldLabel>Đáp án đúng</FieldLabel>
                        <div className="text-sm text-muted-foreground">
                          Sẽ được chấm tự động dựa trên đáp án mẫu
                        </div>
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
                  </div>

                  <Button onClick={addQuestion} className="w-full" variant="default">
                    <Plus className="w-4 h-4 mr-2" />
                    {editingId ? 'Cập nhật câu hỏi' : '+ Thêm câu hỏi'}
                  </Button>
                </div>
              </div>

              {/* Questions List */}
              {examData.questions.length > 0 && (
                <div className="border-t pt-6">
                  <h3 className="text-sm font-medium mb-4">Danh sách câu hỏi ({examData.questions.length})</h3>
                  <div className="space-y-3 max-h-[400px] overflow-y-auto">
                    {examData.questions.map((q) => (
                      <div key={q.id} className="rounded-lg border border-border bg-card p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm text-foreground">
                              <span className="text-primary mr-2">Câu {q.number}:</span>
                              <span className="line-clamp-2">{q.question}</span>
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-xs">
                                {q.format === 'mcq' ? 'Trắc nghiệm' :
                                 q.format === 'true_false' ? 'Đúng/Sai' : 'Tự luận'}
                              </Badge>
                              <Badge variant="secondary" className="text-xs">
                                ✓ {q.correct_answer}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => editQuestion(q.id)}
                              className="text-xs h-8 px-2"
                            >
                              Sửa
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-xs h-8 px-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                              onClick={() => setDeleteConfirm(q.id)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>

                        {/* Show options based on format */}
                        {q.format === 'mcq' && (
                          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                            {(q.options as McqOptions).A && <div>A: {(q.options as McqOptions).A}</div>}
                            {(q.options as McqOptions).B && <div>B: {(q.options as McqOptions).B}</div>}
                            {(q.options as McqOptions).C && <div>C: {(q.options as McqOptions).C}</div>}
                            {(q.options as McqOptions).D && <div>D: {(q.options as McqOptions).D}</div>}
                          </div>
                        )}

                        {q.format === 'true_false' && (
                          <div className="space-y-1 text-xs text-muted-foreground">
                            {(q.options as TrueFalseOptions).statements?.map((stmt, idx) => (
                              <div key={idx} className="flex items-center gap-2">
                                <span>{idx + 1}. {stmt.content}</span>
                                <Badge variant={stmt.is_true ? "default" : "secondary"} className="text-xs">
                                  {stmt.is_true ? 'Đúng' : 'Sai'}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        )}

                        {q.format === 'short_answer' && (
                          <div className="text-xs text-muted-foreground">
                            <strong>Đáp án mẫu:</strong> {(q.options as ShortAnswerOptions).sample_answer}
                          </div>
                        )}

                        {q.explanation && (
                          <div className="text-xs text-muted-foreground mt-2 p-2 bg-muted rounded">
                            <strong>Giải thích:</strong> {q.explanation}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Submit Button */}
      <div className="flex gap-3">
        <Button
          onClick={handleSubmitExam}
          disabled={loading || !examData.title}
          className="flex-1"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Đang tạo đề...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Tạo đề thi
            </>
          )}
        </Button>
      </div>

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
