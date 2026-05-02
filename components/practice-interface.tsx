'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Question, Subject } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { 
  ArrowLeft,
  ChevronLeft, 
  ChevronRight, 
  CheckCircle,
  XCircle,
  Lightbulb,
  RotateCcw,
} from 'lucide-react'
import Link from 'next/link'

interface PracticeInterfaceProps {
  questions: Question[]
  subject: Subject
  topic: string
  isRandom?: boolean
}

const subjectLabels: Record<string, string> = {
  math: 'Toán học',
  physics: 'Vật lý',
  chemistry: 'Hóa học',
}

export function PracticeInterface({ questions, subject, topic, isRandom }: PracticeInterfaceProps) {
  const router = useRouter()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [showAnswer, setShowAnswer] = useState(false)
  const [stats, setStats] = useState({ correct: 0, incorrect: 0 })

  const currentQuestion = questions[currentIndex]

  const handleAnswer = (option: string) => {
    if (showAnswer) return
    setSelectedAnswer(option)
  }

  const checkAnswer = () => {
    if (!selectedAnswer) return
    setShowAnswer(true)
    
    if (selectedAnswer === currentQuestion.correct_answer) {
      setStats((prev) => ({ ...prev, correct: prev.correct + 1 }))
    } else {
      setStats((prev) => ({ ...prev, incorrect: prev.incorrect + 1 }))
    }
  }

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1)
      setSelectedAnswer(null)
      setShowAnswer(false)
    }
  }

  const prevQuestion = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1)
      setSelectedAnswer(null)
      setShowAnswer(false)
    }
  }

  const restart = () => {
    setCurrentIndex(0)
    setSelectedAnswer(null)
    setShowAnswer(false)
    setStats({ correct: 0, incorrect: 0 })
  }

  const isComplete = currentIndex === questions.length - 1 && showAnswer

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href={isRandom ? '/practice' : `/practice/${subject}`}>
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-bold">{subjectLabels[subject]} - {topic}</h1>
            <p className="text-sm text-muted-foreground">
              Câu {currentIndex + 1}/{questions.length}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 text-green-600">
            <CheckCircle className="h-4 w-4" />
            <span className="font-medium">{stats.correct}</span>
          </div>
          <div className="flex items-center gap-1 text-red-600">
            <XCircle className="h-4 w-4" />
            <span className="font-medium">{stats.incorrect}</span>
          </div>
        </div>
      </div>

      {/* Progress */}
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-primary transition-all"
          style={{ width: `${((currentIndex + (showAnswer ? 1 : 0)) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question */}
      <Card>
        <CardContent className="p-6">
          <p className="text-lg mb-6 whitespace-pre-wrap">{currentQuestion.question}</p>

          <div className="space-y-3">
            {(['A', 'B', 'C', 'D'] as const).map((option) => {
              const isSelected = selectedAnswer === option
              const isCorrect = currentQuestion.correct_answer === option
              const showCorrect = showAnswer && isCorrect
              const showIncorrect = showAnswer && isSelected && !isCorrect

              return (
                <button
                  key={option}
                  onClick={() => handleAnswer(option)}
                  disabled={showAnswer}
                  className={cn(
                    'w-full text-left p-4 rounded-lg border transition-all',
                    !showAnswer && isSelected && 'border-primary bg-primary/5 ring-2 ring-primary',
                    !showAnswer && !isSelected && 'hover:bg-muted hover:border-muted-foreground/20',
                    showCorrect && 'border-green-500 bg-green-500/10',
                    showIncorrect && 'border-red-500 bg-red-500/10',
                    showAnswer && !showCorrect && !showIncorrect && 'opacity-50'
                  )}
                >
                  <span className={cn(
                    'inline-flex items-center justify-center w-8 h-8 rounded-full mr-3 text-sm font-medium',
                    showCorrect ? 'bg-green-500 text-white' :
                    showIncorrect ? 'bg-red-500 text-white' :
                    isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted'
                  )}>
                    {option}
                  </span>
                  {currentQuestion.options[option]}
                  {showCorrect && <CheckCircle className="inline h-5 w-5 ml-2 text-green-500" />}
                  {showIncorrect && <XCircle className="inline h-5 w-5 ml-2 text-red-500" />}
                </button>
              )
            })}
          </div>

          {/* Explanation */}
          {showAnswer && currentQuestion.explanation && (
            <div className="mt-6 p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
              <div className="flex items-center gap-2 text-blue-600 font-medium mb-2">
                <Lightbulb className="h-5 w-5" />
                Giải thích
              </div>
              <p className="text-sm">{currentQuestion.explanation}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={prevQuestion}
          disabled={currentIndex === 0}
        >
          <ChevronLeft className="h-4 w-4 mr-2" />
          Câu trước
        </Button>

        {!showAnswer ? (
          <Button onClick={checkAnswer} disabled={!selectedAnswer}>
            Kiểm tra
          </Button>
        ) : isComplete ? (
          <Button onClick={restart}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Làm lại
          </Button>
        ) : (
          <Button onClick={nextQuestion}>
            Câu sau
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        )}
      </div>

      {/* Completion message */}
      {isComplete && (
        <Card className="text-center p-6">
          <h2 className="text-2xl font-bold mb-2">Hoàn thành!</h2>
          <p className="text-muted-foreground mb-4">
            Bạn đã trả lời đúng {stats.correct}/{questions.length} câu hỏi
          </p>
          <div className="flex justify-center gap-4">
            <Button variant="outline" onClick={restart}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Làm lại
            </Button>
            <Button asChild>
              <Link href="/practice">Chọn chủ đề khác</Link>
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}
