import Link from 'next/link'
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { requireAdmin } from '@/lib/auth'
import type { AttemptWithTest, Question, McqOptions, TrueFalseOptions, ShortAnswerOptions } from '@/lib/types'

interface AdminAttemptDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function AdminAttemptDetailPage({ params }: AdminAttemptDetailPageProps) {
  const { id } = await params
  const { supabase } = await requireAdmin()

  const { data: attempt, error: attemptError } = await supabase
    .from('attempts')
    .select(`
      *,
      test:tests(*),
      profile:profiles!attempts_user_id_fkey(email, full_name)
    `)
    .eq('id', id)
    .single()

  if (attemptError || !attempt) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 p-6">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/admin/performance">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <Card>
          <CardHeader>
            <CardTitle>Không tìm thấy bài làm</CardTitle>
            <CardDescription>Bài làm không tồn tại hoặc đã bị xoá.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  const typedAttempt = attempt as AttemptWithTest & { profile?: { email?: string; full_name?: string } }
  const questionIds = ((typedAttempt.test as any)?.question_ids || []) as string[]

  const { data: questions, error: questionsError } = await supabase
    .from('questions')
    .select('*')
    .in('id', questionIds)

  if (questionsError || !questions) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 p-6">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/admin/performance">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <Card>
          <CardHeader>
            <CardTitle>Không tải được danh sách câu hỏi</CardTitle>
            <CardDescription>Vui lòng thử lại sau.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  const typedQuestions = questions as Question[]

  const formatSeconds = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const flagged = Array.isArray((typedAttempt as any).flagged_questions) ? ((typedAttempt as any).flagged_questions as string[]) : []
  const timePerQuestion: Record<string, number> =
    (typedAttempt as any).time_per_question && typeof (typedAttempt as any).time_per_question === 'object'
      ? ((typedAttempt as any).time_per_question as Record<string, number>)
      : {}

  const detailedResults = typedQuestions.map((question) => {
    const userAnswer = typedAttempt.answers?.[question.id]
    let isCorrect = false

    if (question.question_format === 'mcq') {
      isCorrect = userAnswer === question.correct_answer
    } else if (question.question_format === 'true_false') {
      isCorrect = userAnswer === question.correct_answer
    } else if (question.question_format === 'short_answer') {
      const userAns = (userAnswer || '').toLowerCase().trim()
      const correctAns = ((question.options as ShortAnswerOptions).sample_answer || '').toLowerCase().trim()
      isCorrect = userAns === correctAns
    }

    return {
      question,
      userAnswer,
      isCorrect,
      correctAnswer: question.correct_answer,
      timeSpentSeconds: Number(timePerQuestion[question.id]) || 0,
      isFlagged: flagged.includes(question.id),
    }
  })

  const correctCount = detailedResults.filter((r) => r.isCorrect).length
  const score = Number(typedAttempt.score) || 0

  return (
    <div className="max-w-4xl mx-auto space-y-6 p-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/admin/performance">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight truncate">Chi tiết bài làm</h1>
          <p className="text-muted-foreground mt-1 truncate">
            {typedAttempt.test.title} • {typedAttempt.profile?.full_name || typedAttempt.profile?.email || typedAttempt.user_id}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tóm tắt</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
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
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold">{flagged.length}</div>
              <div className="text-sm text-muted-foreground">Cắm cờ</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Chi tiết từng câu</CardTitle>
          <CardDescription>Gồm đáp án, thời gian theo câu và trạng thái cắm cờ.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {detailedResults.map((result, index) => (
            <div key={result.question.id} className="p-4 border rounded-lg space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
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
                      {result.question.question_format === 'mcq'
                        ? 'Trắc nghiệm'
                        : result.question.question_format === 'true_false'
                          ? 'Đúng/Sai'
                          : 'Tự luận'}
                    </Badge>
                  </div>

                  {result.question.question_format === 'mcq' && (
                    <div className="space-y-2">
                      {(['A', 'B', 'C', 'D'] as const).map((option) => {
                        const optionText = (result.question.options as McqOptions)[option]
                        const isUserAnswer = result.userAnswer === option
                        const isCorrectAnswer = result.correctAnswer === option
                        return (
                          <div
                            key={option}
                            className={`p-3 rounded border ${
                              isCorrectAnswer
                                ? 'bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800'
                                : isUserAnswer
                                  ? 'bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800'
                                  : 'bg-muted/30 border-border'
                            }`}
                          >
                            <span className="font-medium mr-2">{option}.</span>
                            <span>{optionText}</span>
                            {isCorrectAnswer && <span className="ml-2 text-green-600 font-medium">(Đáp án đúng)</span>}
                            {isUserAnswer && !isCorrectAnswer && (
                              <span className="ml-2 text-red-600 font-medium">(Học viên chọn)</span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {result.question.question_format === 'true_false' && (
                    <div className="space-y-3">
                      {(result.question.options as TrueFalseOptions).statements?.map((statement, stmtIndex) => {
                        const userAnswerArray = (result.userAnswer || '').split('')
                        const correctAnswerArray = (result.correctAnswer || '').split('')
                        const userChoice = userAnswerArray[stmtIndex]
                        const correctChoice = correctAnswerArray[stmtIndex]
                        return (
                          <div key={stmtIndex} className="p-3 border rounded-lg">
                            <p className="font-medium mb-2">
                              {stmtIndex + 1}. {statement.content}
                            </p>
                            <div className="flex gap-4 text-sm">
                              <div
                                className={`px-3 py-1 rounded ${
                                  correctChoice === '1'
                                    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                    : userChoice === '0' && correctChoice !== '0'
                                      ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                      : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                                }`}
                              >
                                Đúng {correctChoice === '1' && '(Đáp án đúng)'}
                                {userChoice === '0' && correctChoice !== '0' && '(Học viên chọn)'}
                              </div>
                              <div
                                className={`px-3 py-1 rounded ${
                                  correctChoice === '0'
                                    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                    : userChoice === '1' && correctChoice !== '1'
                                      ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                      : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                                }`}
                              >
                                Sai {correctChoice === '0' && '(Đáp án đúng)'}
                                {userChoice === '1' && correctChoice !== '1' && '(Học viên chọn)'}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {result.question.question_format === 'short_answer' && (
                    <div className="space-y-3">
                      <div className="p-3 border rounded-lg">
                        <div className="text-sm text-muted-foreground mb-2">Đáp án học viên:</div>
                        <div
                          className={`p-2 rounded text-sm ${
                            result.isCorrect
                              ? 'bg-green-50 border border-green-200 dark:bg-green-950 dark:border-green-800'
                              : 'bg-red-50 border border-red-200 dark:bg-red-950 dark:border-red-800'
                          }`}
                        >
                          {result.userAnswer || <em className="text-muted-foreground">Không trả lời</em>}
                        </div>
                      </div>
                      <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                        <div className="text-sm text-muted-foreground mb-1">Đáp án mẫu:</div>
                        <div className="text-sm font-medium">{(result.question.options as ShortAnswerOptions).sample_answer}</div>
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
    </div>
  )
}

