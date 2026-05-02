'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Test, Question } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { 
  Clock, 
  Flag, 
  ChevronLeft, 
  ChevronRight, 
  Send,
  AlertTriangle,
  Loader2,
} from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface TestInterfaceProps {
  test: Test
  questions: Question[]
  userId: string
}

export function TestInterface({ test, questions, userId }: TestInterfaceProps) {
  const router = useRouter()
  const supabase = createClient()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [flagged, setFlagged] = useState<Set<string>>(new Set())
  const [timeLeft, setTimeLeft] = useState(test.duration_minutes * 60)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [showSubmitDialog, setShowSubmitDialog] = useState(false)
  const [timePerQuestion, setTimePerQuestion] = useState<Record<string, number>>({})
  const questionStartTime = useRef<number>(Date.now())

  const currentQuestion = questions[currentIndex]

  // Track time spent on each question
  useEffect(() => {
    questionStartTime.current = Date.now()
    return () => {
      const timeSpent = Math.floor((Date.now() - questionStartTime.current) / 1000)
      if (currentQuestion) {
        setTimePerQuestion((prev) => ({
          ...prev,
          [currentQuestion.id]: (prev[currentQuestion.id] || 0) + timeSpent,
        }))
      }
    }
  }, [currentIndex, currentQuestion])

  // Create attempt on mount
  useEffect(() => {
    const createAttempt = async () => {
      const { data } = await supabase
        .from('attempts')
        .insert({
          user_id: userId,
          test_id: test.id,
          answers: {},
          flagged_questions: [],
        })
        .select()
        .single()

      if (data) {
        setAttemptId(data.id)
      }
    }
    createAttempt()
  }, [supabase, userId, test.id])

  // Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          handleSubmit()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  // Auto-save answers
  useEffect(() => {
    if (!attemptId) return

    const saveAnswers = async () => {
      await supabase
        .from('attempts')
        .update({
          answers,
          flagged_questions: Array.from(flagged),
          time_per_question: timePerQuestion,
        })
        .eq('id', attemptId)
    }

    const debounce = setTimeout(saveAnswers, 1000)
    return () => clearTimeout(debounce)
  }, [answers, flagged, timePerQuestion, attemptId, supabase])

  const handleAnswer = (option: string) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: option,
    }))
  }

  const toggleFlag = () => {
    setFlagged((prev) => {
      const newFlagged = new Set(prev)
      if (newFlagged.has(currentQuestion.id)) {
        newFlagged.delete(currentQuestion.id)
      } else {
        newFlagged.add(currentQuestion.id)
      }
      return newFlagged
    })
  }

  const handleSubmit = useCallback(async () => {
    if (!attemptId || submitting) return
    setSubmitting(true)

    // Calculate final time spent on current question
    const finalTimePerQuestion = {
      ...timePerQuestion,
      [currentQuestion.id]: (timePerQuestion[currentQuestion.id] || 0) + 
        Math.floor((Date.now() - questionStartTime.current) / 1000),
    }

    // Calculate score
    let correctCount = 0
    questions.forEach((q) => {
      if (answers[q.id] === q.correct_answer) {
        correctCount++
      }
    })
    const score = (correctCount / questions.length) * 10

    await supabase
      .from('attempts')
      .update({
        answers,
        flagged_questions: Array.from(flagged),
        time_per_question: finalTimePerQuestion,
        score,
        total_questions: questions.length,
        correct_count: correctCount,
        completed_at: new Date().toISOString(),
      })
      .eq('id', attemptId)

    router.push(`/results/${attemptId}`)
  }, [attemptId, answers, flagged, timePerQuestion, questions, currentQuestion, submitting, supabase, router])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const answeredCount = Object.keys(answers).length
  const unansweredCount = questions.length - answeredCount

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-0 bg-background z-10 py-4 -mt-4">
        <div>
          <h1 className="text-xl font-bold">{test.title}</h1>
          <p className="text-sm text-muted-foreground">
            Câu {currentIndex + 1}/{questions.length}
          </p>
        </div>
        <div className={cn(
          'flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-lg font-bold',
          timeLeft <= 300 ? 'bg-destructive/10 text-destructive' : 'bg-muted'
        )}>
          <Clock className="h-5 w-5" />
          {formatTime(timeLeft)}
        </div>
      </div>

      {/* Question navigation */}
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground mb-3">Danh sách câu hỏi</p>
          <div className="flex flex-wrap gap-2">
            {questions.map((q, i) => (
              <button
                key={q.id}
                onClick={() => setCurrentIndex(i)}
                className={cn(
                  'w-10 h-10 rounded-lg text-sm font-medium transition-colors relative',
                  currentIndex === i
                    ? 'bg-primary text-primary-foreground'
                    : answers[q.id]
                    ? 'bg-green-500/20 text-green-700 hover:bg-green-500/30'
                    : 'bg-muted hover:bg-muted/80',
                  flagged.has(q.id) && 'ring-2 ring-orange-500'
                )}
              >
                {i + 1}
                {flagged.has(q.id) && (
                  <Flag className="absolute -top-1 -right-1 h-3 w-3 text-orange-500 fill-orange-500" />
                )}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Question */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <span className="text-sm font-medium text-muted-foreground">
                Câu {currentIndex + 1}
              </span>
              <p className="text-lg mt-2 whitespace-pre-wrap">{currentQuestion.question}</p>
            </div>
            <Button
              variant={flagged.has(currentQuestion.id) ? 'default' : 'outline'}
              size="icon"
              onClick={toggleFlag}
              className={cn(
                flagged.has(currentQuestion.id) && 'bg-orange-500 hover:bg-orange-600'
              )}
            >
              <Flag className="h-4 w-4" />
            </Button>
          </div>

          <div className="space-y-3">
            {(['A', 'B', 'C', 'D'] as const).map((option) => (
              <button
                key={option}
                onClick={() => handleAnswer(option)}
                className={cn(
                  'w-full text-left p-4 rounded-lg border transition-all',
                  answers[currentQuestion.id] === option
                    ? 'border-primary bg-primary/5 ring-2 ring-primary'
                    : 'hover:bg-muted hover:border-muted-foreground/20'
                )}
              >
                <span className={cn(
                  'inline-flex items-center justify-center w-8 h-8 rounded-full mr-3 text-sm font-medium',
                  answers[currentQuestion.id] === option
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted'
                )}>
                  {option}
                </span>
                {currentQuestion.options[option]}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
          disabled={currentIndex === 0}
        >
          <ChevronLeft className="h-4 w-4 mr-2" />
          Câu trước
        </Button>

        {currentIndex === questions.length - 1 ? (
          <Button onClick={() => setShowSubmitDialog(true)}>
            <Send className="h-4 w-4 mr-2" />
            Nộp bài
          </Button>
        ) : (
          <Button
            onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
          >
            Câu sau
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        )}
      </div>

      {/* Submit confirmation dialog */}
      <AlertDialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận nộp bài</AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>Bạn có chắc chắn muốn nộp bài?</p>
              <div className="flex items-center gap-4 mt-4 p-3 bg-muted rounded-lg">
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">{answeredCount}</p>
                  <p className="text-xs text-muted-foreground">Đã trả lời</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-orange-600">{unansweredCount}</p>
                  <p className="text-xs text-muted-foreground">Chưa trả lời</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">{flagged.size}</p>
                  <p className="text-xs text-muted-foreground">Đánh dấu</p>
                </div>
              </div>
              {unansweredCount > 0 && (
                <p className="flex items-center gap-2 text-orange-600 text-sm">
                  <AlertTriangle className="h-4 w-4" />
                  Bạn vẫn còn {unansweredCount} câu chưa trả lời
                </p>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Tiếp tục làm bài</AlertDialogCancel>
            <AlertDialogAction onClick={handleSubmit} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Đang nộp...
                </>
              ) : (
                'Nộp bài'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
