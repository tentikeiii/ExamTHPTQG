import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, XCircle, ArrowLeft } from 'lucide-react'
import type { AttemptWithTest, Question, QuestionFormat, McqOptions, TrueFalseOptions, ShortAnswerOptions } from '@/lib/types'

interface ResultPageProps {
  params: Promise<{ id: string }>
}

export default async function ResultPage({ params }: ResultPageProps) {
  const { id } = await params
  const supabase = await createClient()

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/auth/login')
  }

  // Fetch attempt with test
  const { data: attempt, error: attemptError } = await supabase
    .from('attempts')
    .select(`
      *,
      test:tests(*)
    `)
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (attemptError || !attempt) {
    redirect('/dashboard')
  }

  // Fetch questions
  const { data: questions, error: questionsError } = await supabase
    .from('questions')
    .select('*')
    .in('id', (attempt.test as any).question_ids || [])

  if (questionsError) {
    redirect('/dashboard')
  }

  const typedAttempt = attempt as AttemptWithTest
  const typedQuestions = questions as Question[]

  const formatSeconds = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // Calculate detailed results
  const detailedResults = typedQuestions.map(question => {
    const userAnswer = typedAttempt.answers[question.id]
    let isCorrect = false
    const timeSpentSeconds = Number((typedAttempt.time_per_question as any)?.[question.id]) || 0
    const isFlagged = Array.isArray((typedAttempt as any).flagged_questions)
      ? (typedAttempt as any).flagged_questions.includes(question.id)
      : false

    if (question.question_format === 'mcq') {
      isCorrect = userAnswer === question.correct_answer
    } else if (question.question_format === 'true_false') {
      isCorrect = userAnswer === question.correct_answer
    } else if (question.question_format === 'short_answer') {
      // For short answer, compare with sample answer
      const userAns = (userAnswer || '').toLowerCase().trim()
      const correctAns = ((question.options as ShortAnswerOptions).sample_answer || '').toLowerCase().trim()
      isCorrect = userAns === correctAns
    }

    return {
      question,
      userAnswer,
      isCorrect,
      correctAnswer: question.correct_answer,
      timeSpentSeconds,
      isFlagged,
    }
  })

  const correctCount = detailedResults.filter(r => r.isCorrect).length
  const score = typedAttempt.score || 0

  return (
    <div className="max-w-4xl mx-auto space-y-6 p-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/history">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Kết quả bài thi</h1>
          <p className="text-muted-foreground mt-1">
            {typedAttempt.test.title}
          </p>
        </div>
      </div>

      {/* Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Tóm tắt</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">{score.toFixed(1)}/10</div>
              <div className="text-sm text-muted-foreground">Điểm số</div>
            </div>
            <div className="text-center p-4 bg-green-50 dark:bg-green-950 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{correctCount}</div>
              <div className="text-sm text-muted-foreground">Đúng</div>
            </div>
            <div className="text-center p-4 bg-red-50 dark:bg-red-950 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{typedQuestions.length - correctCount}</div>
              <div className="text-sm text-muted-foreground">Sai</div>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold">{typedQuestions.length}</div>
              <div className="text-sm text-muted-foreground">Tổng câu</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Results */}
      <Card>
        <CardHeader>
          <CardTitle>Chi tiết từng câu</CardTitle>
          <CardDescription>
            Xem đáp án của bạn và đáp án đúng
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {detailedResults.map((result, index) => (
            <div
              key={result.question.id}
              className="p-4 border rounded-lg space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline">Câu {index + 1}</Badge>
                    {result.isCorrect ? (
                      <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Đúng
                      </Badge>
                    ) : (
                      <Badge variant="destructive">
                        <XCircle className="w-3 h-3 mr-1" />
                        Sai
                      </Badge>
                    )}
                    <Badge variant="secondary" className="text-xs">
                      ⏱ {formatSeconds(result.timeSpentSeconds)}
                    </Badge>
                    {result.isFlagged && (
                      <Badge className="bg-yellow-100 text-yellow-900 dark:bg-yellow-900 dark:text-yellow-100">
                        Cắm cờ
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <p className="text-base leading-relaxed">{result.question.question}</p>
                    <Badge variant="outline" className="text-xs">
                      {result.question.question_format === 'mcq' ? 'Trắc nghiệm' :
                       result.question.question_format === 'true_false' ? 'Đúng/Sai' : 'Tự luận'}
                    </Badge>
                  </div>

                  {/* MCQ Display */}
                  {result.question.question_format === 'mcq' && (
                    <div className="space-y-2">
                      {(['A', 'B', 'C', 'D'] as const).map((option) => {
                        const optionText = (result.question.options as McqOptions)[option]
                        const isUserAnswer = result.userAnswer === option
                        const isCorrectAnswer = result.correctAnswer === option

                        return (
                          <div
                            key={option}
                            className={`p-2 rounded border text-sm ${
                              isCorrectAnswer
                                ? 'border-green-500 bg-green-50 dark:bg-green-950'
                                : isUserAnswer && !result.isCorrect
                                ? 'border-red-500 bg-red-50 dark:bg-red-950'
                                : 'border-muted'
                            }`}
                          >
                            <span className="font-medium">{option}.</span> {optionText}
                            {isCorrectAnswer && <span className="ml-2 text-green-600 font-medium">(Đáp án đúng)</span>}
                            {isUserAnswer && !result.isCorrect && <span className="ml-2 text-red-600 font-medium">(Bạn chọn)</span>}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* True/False Display */}
                  {result.question.question_format === 'true_false' && (
                    <div className="space-y-3">
                      {(result.question.options as TrueFalseOptions).statements?.map((statement, stmtIndex) => {
                        const userAnswerArray = (result.userAnswer || '').split('')
                        const correctAnswerArray = (result.correctAnswer || '').split('')
                        const userChoice = userAnswerArray[stmtIndex]
                        const correctChoice = correctAnswerArray[stmtIndex]
                        const isUserCorrect = userChoice === correctChoice

                        return (
                          <div key={stmtIndex} className="p-3 border rounded-lg">
                            <p className="font-medium mb-2">{stmtIndex + 1}. {statement.content}</p>
                            <div className="flex gap-4 text-sm">
                              <div className={`px-3 py-1 rounded ${
                                correctChoice === '1'
                                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                  : userChoice === '0' && correctChoice !== '0'
                                  ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                  : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                              }`}>
                                Đúng {correctChoice === '1' && '(Đáp án đúng)'}
                                {userChoice === '0' && correctChoice !== '0' && '(Bạn chọn)'}
                              </div>
                              <div className={`px-3 py-1 rounded ${
                                correctChoice === '0'
                                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                  : userChoice === '1' && correctChoice !== '1'
                                  ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                  : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                              }`}>
                                Sai {correctChoice === '0' && '(Đáp án đúng)'}
                                {userChoice === '1' && correctChoice !== '1' && '(Bạn chọn)'}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Short Answer Display */}
                  {result.question.question_format === 'short_answer' && (
                    <div className="space-y-3">
                      <div className="p-3 border rounded-lg">
                        <div className="text-sm text-muted-foreground mb-2">Đáp án của bạn:</div>
                        <div className={`p-2 rounded text-sm ${
                          result.isCorrect
                            ? 'bg-green-50 border border-green-200 dark:bg-green-950 dark:border-green-800'
                            : 'bg-red-50 border border-red-200 dark:bg-red-950 dark:border-red-800'
                        }`}>
                          {result.userAnswer || <em className="text-muted-foreground">Không trả lời</em>}
                        </div>
                      </div>
                      <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                        <div className="text-sm text-muted-foreground mb-1">Đáp án đúng:</div>
                        <div className="text-sm font-medium">
                          {(result.question.options as ShortAnswerOptions).sample_answer}
                        </div>
                      </div>
                    </div>
                  )}

                  {result.question.explanation && (
                    <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-950 rounded text-sm">
                      <strong>Giải thích:</strong> {result.question.explanation}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button asChild variant="outline">
          <Link href="/tests">Làm bài thi khác</Link>
        </Button>
        <Button asChild>
          <Link href="/dashboard">Về trang chủ</Link>
        </Button>
      </div>
    </div>
  )
}
