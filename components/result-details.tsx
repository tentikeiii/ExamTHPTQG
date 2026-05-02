'use client'

import { useState } from 'react'
import type { Question } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CheckCircle, XCircle, Clock, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react'

interface ResultDetailsProps {
  questions: Question[]
  answers: Record<string, string>
  timePerQuestion: Record<string, number>
}

export function ResultDetails({ questions, answers, timePerQuestion }: ResultDetailsProps) {
  const [expandedQuestions, setExpandedQuestions] = useState<Set<string>>(new Set())
  const [filter, setFilter] = useState<'all' | 'correct' | 'incorrect'>('all')

  const toggleExpand = (id: string) => {
    setExpandedQuestions((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }

  const filteredQuestions = questions.filter((q) => {
    if (filter === 'all') return true
    const isCorrect = answers[q.id] === q.correct_answer
    return filter === 'correct' ? isCorrect : !isCorrect
  })

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}m ${secs}s`
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-2">
        {[
          { value: 'all', label: 'Tất cả' },
          { value: 'correct', label: 'Đúng' },
          { value: 'incorrect', label: 'Sai' },
        ].map((f) => (
          <Button
            key={f.value}
            size="sm"
            variant={filter === f.value ? 'default' : 'outline'}
            onClick={() => setFilter(f.value as typeof filter)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {/* Questions */}
      <div className="space-y-3">
        {filteredQuestions.map((question, index) => {
          const userAnswer = answers[question.id]
          const isCorrect = userAnswer === question.correct_answer
          const isExpanded = expandedQuestions.has(question.id)
          const timeSpent = timePerQuestion[question.id] || 0

          return (
            <div
              key={question.id}
              className={cn(
                'border rounded-lg overflow-hidden',
                isCorrect ? 'border-green-500/30' : 'border-red-500/30'
              )}
            >
              <button
                onClick={() => toggleExpand(question.id)}
                className="w-full flex items-center gap-4 p-4 text-left hover:bg-muted/50 transition-colors"
              >
                {isCorrect ? (
                  <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium">
                    Câu {questions.indexOf(question) + 1}
                  </p>
                  <p className="text-sm text-muted-foreground truncate">
                    {question.question}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatTime(timeSpent)}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="px-4 pb-4 border-t bg-muted/30">
                  <p className="py-4 whitespace-pre-wrap">{question.question}</p>

                  <div className="space-y-2 mb-4">
                    {(['A', 'B', 'C', 'D'] as const).map((option) => {
                      const isUserAnswer = userAnswer === option
                      const isCorrectAnswer = question.correct_answer === option

                      return (
                        <div
                          key={option}
                          className={cn(
                            'p-3 rounded-lg border',
                            isCorrectAnswer && 'bg-green-500/10 border-green-500/30',
                            isUserAnswer && !isCorrectAnswer && 'bg-red-500/10 border-red-500/30',
                            !isUserAnswer && !isCorrectAnswer && 'bg-muted/50'
                          )}
                        >
                          <span className={cn(
                            'inline-flex items-center justify-center w-6 h-6 rounded-full mr-2 text-xs font-medium',
                            isCorrectAnswer ? 'bg-green-500 text-white' :
                            isUserAnswer ? 'bg-red-500 text-white' : 'bg-muted'
                          )}>
                            {option}
                          </span>
                          {question.options[option]}
                          {isCorrectAnswer && (
                            <CheckCircle className="inline h-4 w-4 ml-2 text-green-500" />
                          )}
                          {isUserAnswer && !isCorrectAnswer && (
                            <XCircle className="inline h-4 w-4 ml-2 text-red-500" />
                          )}
                        </div>
                      )
                    })}
                  </div>

                  {question.explanation && (
                    <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
                      <div className="flex items-center gap-2 text-blue-600 font-medium mb-1">
                        <Lightbulb className="h-4 w-4" />
                        Giải thích
                      </div>
                      <p className="text-sm">{question.explanation}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
