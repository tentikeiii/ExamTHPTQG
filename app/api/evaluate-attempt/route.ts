import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { attempt_id, test_id, user_id } = body

    const supabase = await createClient()

    // Xác thực người dùng
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Không được phép truy cập' }, { status: 401 })
    }

    // Lấy thông tin bài làm
    const { data: attempt } = await supabase
      .from('attempts')
      .select('*')
      .eq('id', attempt_id)
      .single()

    if (!attempt) {
      return NextResponse.json({ error: 'Không tìm thấy bài làm' }, { status: 404 })
    }

    // Lấy thông tin đề thi
    const { data: test } = await supabase
      .from('tests')
      .select('*')
      .eq('id', test_id)
      .single()

    if (!test) {
      return NextResponse.json({ error: 'Không tìm thấy đề thi' }, { status: 404 })
    }

    // Lấy các câu hỏi
    const { data: questions } = await supabase
      .from('questions')
      .select('*')
      .in('id', test.question_ids || [])

    if (!questions) {
      return NextResponse.json({ error: 'Không tìm thấy câu hỏi' }, { status: 404 })
    }

    // Tính toán đánh giá chi tiết
    let totalPoints = 0
    let earnedPoints = 0
    const detailedEvaluation: Array<{
      question_id: string
      user_answer: string
      is_correct: boolean
      feedback: string
      points: number
    }> = []

    for (const question of questions) {
      const userAnswer = attempt.answers[question.id]
      let isCorrect = false
      let feedback = ''
      let points = 0

      totalPoints += 1

      if (question.question_format === 'mcq') {
        isCorrect = userAnswer === question.correct_answer
        feedback = isCorrect
          ? `✓ Chính xác! Bạn chọn đáp án ${userAnswer}.`
          : `✗ Sai. Đáp án đúng là ${question.correct_answer}. ${question.explanation || ''}`
        points = isCorrect ? 1 : 0
      } else if (question.question_format === 'true_false') {
        isCorrect = userAnswer === question.correct_answer
        feedback = isCorrect
          ? `✓ Chính xác!`
          : `✗ Sai. ${question.explanation || ''}`
        points = isCorrect ? 1 : 0
      } else if (question.question_format === 'short_answer') {
        const userAns = (userAnswer || '').toLowerCase().trim()
        const correctAns = ((question.options as any)?.sample_answer || '').toLowerCase().trim()
        isCorrect = userAns === correctAns

        if (isCorrect) {
          feedback = `✓ Chính xác! Bạn đã trả lời: "${userAnswer}"`
          points = 1
        } else {
          feedback = `✗ Không hoàn toàn chính xác. Bạn trả lời: "${userAnswer}". Đáp án mẫu: "${(question.options as any)?.sample_answer}". ${question.explanation || ''}`
          // Tính điểm một phần dựa trên độ giống nhau
          points = userAns.length > 0 ? 0.5 : 0
        }
      }

      if (isCorrect) earnedPoints += points

      detailedEvaluation.push({
        question_id: question.id,
        user_answer: userAnswer || 'Không trả lời',
        is_correct: isCorrect,
        feedback,
        points,
      })
    }

    // Tạo báo cáo đánh giá
    const evaluationReport = {
      attempt_id,
      test_id,
      user_id,
      total_points: totalPoints,
      earned_points: earnedPoints,
      score_scale_10: (earnedPoints / totalPoints) * 10,
      detailed_evaluation: detailedEvaluation,
      summary: `Bạn đã trả lời đúng ${Math.round(earnedPoints)} / ${totalPoints} câu. Điểm: ${((earnedPoints / totalPoints) * 10).toFixed(1)}/10`,
      generated_at: new Date().toISOString(),
    }

    return NextResponse.json(evaluationReport)
  } catch (error) {
    console.error('Lỗi khi đánh giá:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Lỗi không xác định' },
      { status: 500 }
    )
  }
}
