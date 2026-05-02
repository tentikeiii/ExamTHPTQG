import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const requestSchema = z.object({
  subject: z.enum(['math', 'physics', 'chemistry']),
  title: z.string().min(1),
  duration: z.number().min(30).max(180),
  part: z.enum(['part1', 'part2', 'part3']),
  mode: z.enum(['bank', 'ai']),
  partCount: z.number().int().min(1).max(60).optional(),
})

const part1Schema = z.array(
  z.object({
    content: z.string().min(1),
    options: z.object({
      A: z.string().min(1),
      B: z.string().min(1),
      C: z.string().min(1),
      D: z.string().min(1),
    }),
    correct: z.enum(['A', 'B', 'C', 'D']),
  }),
)

const part2Schema = z.array(
  z.object({
    content: z.string().min(1),
    statements: z
      .array(
        z.object({
          content: z.string().min(1),
          correct: z.boolean(),
        }),
      )
      .length(4),
  }),
)

const part3Schema = z.array(
  z.object({
    content: z.string().min(1),
    answer: z.string().min(1),
  }),
)

const partCountMap = {
  math: { part1: 12, part2: 4, part3: 6 },
  physics: { part1: 18, part2: 4, part3: 6 },
  chemistry: { part1: 18, part2: 4, part3: 6 },
} as const

type Subject = 'math' | 'physics' | 'chemistry'
type BankQuestion = {
  id: string
  topic: string
  question: string
  options: Record<'A' | 'B' | 'C' | 'D', string>
  correct_answer: 'A' | 'B' | 'C' | 'D' | 'N/A'
}

async function assertAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { ok: false as const, status: 401 }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return { ok: false as const, status: 403 }

  return { ok: true as const }
}

function subjectLabel(subject: Subject) {
  if (subject === 'math') return 'Toán'
  if (subject === 'physics') return 'Vật lý'
  return 'Hóa học'
}

function toPart2FromBank(subject: Subject, title: string, bank: BankQuestion[], count: number) {
  return Array.from({ length: count }, (_, idx) => {
    const base = bank[idx % Math.max(1, bank.length)]
    const topic = base?.topic || `Chủ đề ${idx + 1}`
    return {
      content:
        `Trong đề "${title}", xét nhận định sau về ${topic}. Hãy chọn Đúng/Sai cho từng ý.`,
      statements: [
        { content: `Mệnh đề a) liên quan trực tiếp đến ${topic}.`, correct: true },
        { content: `Mệnh đề b) là hệ quả tương đương của mệnh đề a).`, correct: false },
        { content: `Mệnh đề c) áp dụng được trong trường hợp chuẩn của ${subjectLabel(subject)}.`, correct: true },
        { content: `Mệnh đề d) luôn đúng với mọi dữ kiện của bài toán.`, correct: false },
      ],
    }
  })
}

function toPart3FromBank(subject: Subject, title: string, bank: BankQuestion[], count: number) {
  return Array.from({ length: count }, (_, idx) => {
    const base = bank[idx % Math.max(1, bank.length)]
    const topic = base?.topic || `Chủ đề ${idx + 1}`
    return {
      content: `Đề "${title}" - Câu ngắn ${idx + 1}: Nêu kết quả chính của dạng bài ${topic}.`,
      answer: base?.correct_answer ? `Đáp án tham chiếu: ${base.correct_answer}` : 'Đáp án mẫu',
    }
  })
}

export async function POST(request: Request) {
  const auth = await assertAdmin()
  if (!auth.ok) {
    return NextResponse.json({ error: auth.status === 401 ? 'Unauthorized' : 'Forbidden' }, { status: auth.status })
  }

  try {
    const body = await request.json()
    const payload = requestSchema.parse(body)
    const admin = createAdminClient()

    const { data: rawBank, error: bankError } = await admin
      .from('questions')
      .select('id, topic, question, options, correct_answer')
      .eq('subject', payload.subject)
      .order('created_at', { ascending: false })
      .limit(200)

    if (bankError) {
      return NextResponse.json({ error: bankError.message }, { status: 400 })
    }

    const bank = (rawBank || []).filter((item) => {
      const o = item.options as Record<string, string> | null
      return o && o.A && o.B && o.C && o.D
    }) as BankQuestion[]

    const desiredCount = payload.partCount ?? partCountMap[payload.subject][payload.part]

    if (payload.part === 'part1') {
      if (bank.length === 0) {
        return NextResponse.json({ error: 'Chưa có câu hỏi trong ngân hàng cho môn này.' }, { status: 400 })
      }

      const selected = Array.from({ length: desiredCount }, (_, idx) => {
        const base = bank[idx % bank.length]
        return {
          content:
            payload.mode === 'ai'
              ? `[AI đề xuất] ${base.question}`
              : base.question,
          options: base.options,
          correct: base.correct_answer,
        }
      })

      return NextResponse.json({ part: 'part1', data: part1Schema.parse(selected) })
    }

    if (payload.part === 'part2') {
      const generated = toPart2FromBank(payload.subject, payload.title, bank, desiredCount)
      return NextResponse.json({ part: 'part2', data: part2Schema.parse(generated) })
    }

    const generated = toPart3FromBank(payload.subject, payload.title, bank, desiredCount)
    return NextResponse.json({ part: 'part3', data: part3Schema.parse(generated) })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Dữ liệu tạo đề không đúng định dạng.', issues: error.issues }, { status: 400 })
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Đã có lỗi không xác định.' },
      { status: 500 },
    )
  }
}
