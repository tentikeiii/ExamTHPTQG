'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Clock, Send, CheckCircle, Circle, ArrowLeft, Flag } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Test, Question, QuestionFormat, McqOptions, TrueFalseOptions, ShortAnswerOptions } from '@/lib/types'

interface ExamUIProps {
  test: Test
  questions: Question[]
}

interface AnswerState {
  [questionId: string]: string | null
}

export function ExamUI({ test, questions }: ExamUIProps) {
  const router = useRouter()
  const supabase = createClient()
  const [answers, setAnswers] = useState<AnswerState>({})
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [timeLeft, setTimeLeft] = useState(test.duration_minutes * 60) // seconds
  const [showSubmitDialog, setShowSubmitDialog] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [score, setScore] = useState<number | null>(null)
  const [correctCount, setCorrectCount] = useState(0)
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<string, boolean>>({})
  const [timePerQuestion, setTimePerQuestion] = useState<Record<string, number>>({})
  const questionRefs = useRef<(HTMLDivElement | null)[]>([])
  const startedAtRef = useRef<string>(new Date().toISOString())
  const timePerQuestionRef = useRef<Record<string, number>>({})
  const activeQuestionRef = useRef<{ questionId: string | null; atMs: number }>({
    questionId: questions[0]?.id ?? null,
    atMs: Date.now(),
  })

  const activeQuestionId = useMemo(() => questions[currentQuestionIndex]?.id ?? null, [questions, currentQuestionIndex])

  // Timer
  useEffect(() => {
    if (timeLeft <= 0 || submitted) return

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          handleSubmitExam()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [timeLeft, submitted])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const addTimeForQuestion = (questionId: string, deltaSeconds: number) => {
    if (!questionId || deltaSeconds <= 0) return
    const next = {
      ...timePerQuestionRef.current,
      [questionId]: (timePerQuestionRef.current[questionId] || 0) + deltaSeconds,
    }
    timePerQuestionRef.current = next
    setTimePerQuestion(next)
  }

  const flushActiveQuestionTime = () => {
    const nowMs = Date.now()
    const { questionId, atMs } = activeQuestionRef.current
    if (questionId) {
      const deltaSeconds = Math.max(0, Math.round((nowMs - atMs) / 1000))
      addTimeForQuestion(questionId, deltaSeconds)
    }
    activeQuestionRef.current.atMs = nowMs
  }

  // Track time per question based on which question is active (currentQuestionIndex).
  useEffect(() => {
    const nowMs = Date.now()
    const prev = activeQuestionRef.current
    if (prev.questionId && prev.questionId !== activeQuestionId) {
      const deltaSeconds = Math.max(0, Math.round((nowMs - prev.atMs) / 1000))
      addTimeForQuestion(prev.questionId, deltaSeconds)
    }
    activeQuestionRef.current = { questionId: activeQuestionId, atMs: nowMs }
  }, [activeQuestionId])

  // Improve accuracy when user scrolls manually: keep currentQuestionIndex in sync via IntersectionObserver.
  useEffect(() => {
    if (submitted) return
    const elements = questionRefs.current.filter(Boolean) as HTMLDivElement[]
    if (elements.length === 0) return

    let rafId: number | null = null
    const visibleByIndex = new Map<number, number>()

    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLDivElement
          const idx = elements.indexOf(el)
          if (idx >= 0) visibleByIndex.set(idx, e.intersectionRatio)
        }
        if (rafId) cancelAnimationFrame(rafId)
        rafId = requestAnimationFrame(() => {
          let bestIndex = currentQuestionIndex
          let bestRatio = visibleByIndex.get(bestIndex) ?? 0
          for (const [idx, ratio] of visibleByIndex.entries()) {
            if (ratio > bestRatio) {
              bestRatio = ratio
              bestIndex = idx
            }
          }
          if (bestIndex !== currentQuestionIndex && bestRatio >= 0.55) setCurrentQuestionIndex(bestIndex)
        })
      },
      { threshold: [0.25, 0.55, 0.75] }
    )

    for (const el of elements) observer.observe(el)
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      observer.disconnect()
    }
  }, [questions.length, submitted, currentQuestionIndex])

  const handleAnswerSelect = (questionId: string, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }))
  }

  const scrollToQuestion = (index: number) => {
    setCurrentQuestionIndex(index)
    questionRefs.current[index]?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })
  }

  const toggleFlag = (questionId: string) => {
    setFlaggedQuestions(prev => ({
      ...prev,
      [questionId]: !prev[questionId],
    }))
  }

  const getQuestionStatus = (questionId: string) => {
    const answer = answers[questionId]
    return answer ? 'answered' : 'unanswered'
  }

  const handleSubmitExam = async () => {
    if (submitting) return

    setSubmitting(true)
    try {
      flushActiveQuestionTime()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('User not authenticated')

      // Calculate score
      let correct = 0
      const answerArray = questions.map(q => {
        let isCorrect = false

        if (q.question_format === 'mcq') {
          isCorrect = answers[q.id] === q.correct_answer
        } else if (q.question_format === 'true_false') {
          isCorrect = answers[q.id] === q.correct_answer
        } else if (q.question_format === 'short_answer') {
          // For short answer, we'll do a simple string comparison for now
          // In a real application, you might want more sophisticated matching
          const userAnswer = (answers[q.id] || '').toLowerCase().trim()
          const correctAnswer = ((q.options as ShortAnswerOptions).sample_answer || '').toLowerCase().trim()
          isCorrect = userAnswer === correctAnswer
        }

        if (isCorrect) correct++

        return {
          question_id: q.id,
          answer: answers[q.id] || null,
          is_correct: isCorrect
        }
      })

      // Save attempt
      const { data: attempt, error } = await supabase
        .from('attempts')
        .insert({
          user_id: user.id,
          test_id: test.id,
          answers: answers,
          flagged_questions: Object.entries(flaggedQuestions).filter(([, v]) => v).map(([k]) => k),
          time_per_question: timePerQuestionRef.current,
          score: (correct / questions.length) * 10,
          total_questions: questions.length,
          correct_count: correct,
          started_at: startedAtRef.current,
          completed_at: new Date().toISOString()
        })
        .select()
        .single()

      if (error) throw error

      setScore((correct / questions.length) * 10)
      setCorrectCount(correct)
      setSubmitted(true)
    } catch (err) {
      console.error('Submit error:', err)
      alert('Có lỗi khi nộp bài. Vui lòng thử lại.')
    } finally {
      setSubmitting(false)
      setShowSubmitDialog(false)
    }
  }

  if (submitted) {
    return (
      <div className="bg-background p-4">
        <div className="max-w-4xl mx-auto space-y-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="mb-4"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Card className="p-8 text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Hoàn thành bài thi!</h1>
            <p className="text-muted-foreground mb-6">
              Bạn đã nộp bài thành công
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="p-4 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-primary">{score?.toFixed(1)}/10</div>
                <div className="text-sm text-muted-foreground">Điểm số</div>
              </div>
              <div className="p-4 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-green-600">{correctCount}</div>
                <div className="text-sm text-muted-foreground">Đúng</div>
              </div>
              <div className="p-4 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-red-600">{questions.length - correctCount}</div>
                <div className="text-sm text-muted-foreground">Sai</div>
              </div>
            </div>

            <Button onClick={() => router.push('/dashboard')} className="w-full">
              Về trang chủ
            </Button>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-background">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background border-b border-border p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.back()}
              className="shrink-0"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <h1 className="text-xl font-bold truncate">{test.title}</h1>
              <p className="text-sm text-muted-foreground">
                Môn: {test.subject} • Thời gian: {test.duration_minutes} phút
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="flex items-center gap-2 text-lg font-mono">
              <Clock className="w-5 h-5" />
              {formatTime(timeLeft)}
            </div>
            <Button
              onClick={() => setShowSubmitDialog(true)}
              variant="destructive"
              disabled={submitting}
            >
              <Send className="w-4 h-4 mr-2" />
              Nộp bài
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-4">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left side - Questions */}
          <div className="lg:col-span-3 space-y-6">
            {questions.map((question, index) => (
              <Card
                key={question.id}
                ref={el => questionRefs.current[index] = el}
                className={cn(
                  "p-6 transition-all",
                  index === currentQuestionIndex && "ring-2 ring-primary"
                )}
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline">Câu {index + 1}</Badge>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleFlag(question.id)}
                        className={cn(
                          "h-8 w-8",
                          flaggedQuestions[question.id] ? "text-yellow-600" : "text-muted-foreground"
                        )}
                        title={flaggedQuestions[question.id] ? "Bỏ cắm cờ" : "Cắm cờ câu khó"}
                      >
                        <Flag className={cn("h-4 w-4", flaggedQuestions[question.id] && "fill-yellow-500")} />
                      </Button>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="text-base leading-relaxed">{question.question}</p>
                        <Badge variant="secondary" className="text-xs">
                          {question.question_format === 'mcq' ? 'Trắc nghiệm' :
                           question.question_format === 'true_false' ? 'Đúng/Sai' : 'Tự luận'}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          Thời gian: {formatTime(timePerQuestion[question.id] || 0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* MCQ Options */}
                  {question.question_format === 'mcq' && (
                    <div className="grid grid-cols-1 gap-3">
                      {(['A', 'B', 'C', 'D'] as const).map((option) => {
                        const optionText = (question.options as McqOptions)[option]
                        const isSelected = answers[question.id] === option

                        return (
                          <button
                            key={option}
                            onClick={() => handleAnswerSelect(question.id, option)}
                            className={cn(
                              "p-3 text-left rounded-lg border transition-all hover:bg-muted/50",
                              isSelected && "border-primary bg-primary/5 text-primary"
                            )}
                          >
                            <div className="flex items-start gap-3">
                              <div className={cn(
                                "w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-medium shrink-0",
                                isSelected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground"
                              )}>
                                {isSelected && <CheckCircle className="w-3 h-3" />}
                              </div>
                              <div className="flex-1">
                                <span className="font-medium mr-2">{option}.</span>
                                <span>{optionText}</span>
                              </div>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {/* True/False Options */}
                  {question.question_format === 'true_false' && (
                    <div className="space-y-4">
                      {(question.options as TrueFalseOptions).statements?.map((statement, stmtIndex) => (
                        <div key={stmtIndex} className="p-4 border rounded-lg space-y-3">
                          <p className="font-medium">{stmtIndex + 1}. {statement.content}</p>
                          <div className="flex gap-4">
                            {[
                              { value: '1', label: 'Đúng' },
                              { value: '0', label: 'Sai' }
                            ].map((option) => {
                              const currentAnswer = answers[question.id] || ''
                              const answerArray = currentAnswer.split('')
                              const isSelected = answerArray[stmtIndex] === option.value

                              return (
                                <button
                                  key={option.value}
                                  onClick={() => {
                                    const newAnswerArray = [...(answers[question.id] || '').split('')]
                                    newAnswerArray[stmtIndex] = option.value
                                    // Fill missing positions with empty strings
                                    while (newAnswerArray.length < (question.options as TrueFalseOptions).statements.length) {
                                      newAnswerArray.push('')
                                    }
                                    handleAnswerSelect(question.id, newAnswerArray.join(''))
                                  }}
                                  className={cn(
                                    "flex items-center gap-2 px-4 py-2 rounded-lg border transition-all hover:bg-muted/50",
                                    isSelected && "border-primary bg-primary/5 text-primary"
                                  )}
                                >
                                  <div className={cn(
                                    "w-4 h-4 rounded-full border-2 flex items-center justify-center",
                                    isSelected ? "border-primary bg-primary" : "border-muted-foreground"
                                  )}>
                                    {isSelected && <div className="w-2 h-2 bg-primary-foreground rounded-full" />}
                                  </div>
                                  <span>{option.label}</span>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Short Answer Options */}
                  {question.question_format === 'short_answer' && (
                    <div className="space-y-3">
                      <textarea
                        value={answers[question.id] || ''}
                        onChange={(e) => handleAnswerSelect(question.id, e.target.value)}
                        placeholder="Nhập đáp án của bạn..."
                        className="w-full p-3 border rounded-lg resize-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        rows={4}
                      />
                      {(question.options as ShortAnswerOptions).sample_answer && (
                        <div className="text-sm text-muted-foreground p-3 bg-muted rounded-lg">
                          <strong>Gợi ý:</strong> Đáp án mẫu có {((question.options as ShortAnswerOptions).sample_answer).length} ký tự
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {/* Right side - Question navigation */}
          <div className="lg:col-span-2">
            <Card className="sticky top-24">
              <CardContent className="p-4">
                <h3 className="font-semibold mb-4">Danh sách câu hỏi</h3>
                <div className="grid grid-cols-5 gap-2">
                  {questions.map((question, index) => {
                    const status = getQuestionStatus(question.id)
                    const isCurrent = index === currentQuestionIndex

                    return (
                      <button
                        key={question.id}
                        onClick={() => scrollToQuestion(index)}
                        className={cn(
                          "aspect-square rounded-lg border-2 text-sm font-medium transition-all",
                          isCurrent && "border-primary bg-primary text-primary-foreground",
                          flaggedQuestions[question.id] && !isCurrent && "border-yellow-500 bg-yellow-50 text-yellow-800",
                          status === 'answered' && !isCurrent && "border-green-500 bg-green-50 text-green-700",
                          status === 'unanswered' && !isCurrent && "border-muted bg-muted hover:bg-muted/80"
                        )}
                      >
                        {index + 1}
                      </button>
                    )
                  })}
                </div>

                <div className="mt-6 space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Circle className="w-4 h-4 fill-primary text-primary" />
                    <span>Câu hiện tại</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Circle className="w-4 h-4 fill-green-500 text-green-500" />
                    <span>Đã trả lời</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Circle className="w-4 h-4 fill-muted text-muted-foreground" />
                    <span>Chưa trả lời</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Submit Confirmation Dialog */}
      <AlertDialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <AlertDialogContent>
          <AlertDialogTitle>Xác nhận nộp bài</AlertDialogTitle>
          <AlertDialogDescription>
            Bạn có chắc chắn muốn nộp bài? Sau khi nộp sẽ không thể thay đổi đáp án.
            <br />
            <br />
            <strong>Trạng thái:</strong> {Object.keys(answers).length}/{questions.length} câu đã trả lời
          </AlertDialogDescription>
          <div className="flex gap-2 justify-end">
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSubmitExam}
              disabled={submitting}
              className="bg-primary hover:bg-primary/90"
            >
              {submitting ? 'Đang nộp...' : 'Nộp bài'}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
