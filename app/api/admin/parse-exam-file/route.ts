import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import * as pdfParse from 'pdf-parse'
import * as mammoth from 'mammoth'

interface ParsedQuestion {
  number: number
  question: string
  format: 'mcq' | 'true_false' | 'short_answer'
  options: any
  correct_answer: string
  explanation?: string
}

function parseMCQQuestion(text: string, questionNumber: number): ParsedQuestion | null {
  // Pattern for MCQ: "Câu X: Question text\nA. option1\nB. option2\nC. option3\nD. option4\nĐáp án: A"
  const mcqPattern = /Câu\s+(\d+):\s*([\s\S]*?)(?=A\.|B\.|C\.|D\.)([\s\S]*?)(?=Đáp án:|Câu\s+\d+:|$)/i
  const match = text.match(mcqPattern)

  if (!match) return null

  const questionText = match[2].trim()
  const optionsText = match[3]

  // Extract options
  const optionPattern = /([A-D])\.\s*([^\n]+)/g
  const options: { [key: string]: string } = {}
  let optionMatch

  while ((optionMatch = optionPattern.exec(optionsText)) !== null) {
    options[optionMatch[1]] = optionMatch[2].trim()
  }

  // Extract correct answer
  const answerPattern = /Đáp án:\s*([A-D])/i
  const answerMatch = text.match(answerPattern)
  const correctAnswer = answerMatch ? answerMatch[1] : 'A'

  // Extract explanation if exists
  const explanationPattern = /Giải thích:\s*([\s\S]*?)(?=Câu\s+\d+:|$)/i
  const explanationMatch = text.match(explanationPattern)

  return {
    number: questionNumber,
    question: questionText,
    format: 'mcq',
    options,
    correct_answer: correctAnswer,
    explanation: explanationMatch ? explanationMatch[1].trim() : undefined
  }
}

function parseTrueFalseQuestion(text: string, questionNumber: number): ParsedQuestion | null {
  // Pattern for True/False: "Câu X: Question text\n1. Statement1 (Đúng/Sai)\n2. Statement2 (Đúng/Sai)\nĐáp án: 101"
  const tfPattern = /Câu\s+(\d+):\s*([\s\S]*?)(?=Đáp án:|Câu\s+\d+:|$)/i
  const match = text.match(tfPattern)

  if (!match) return null

  const questionText = match[2].trim()

  // Extract statements
  const statementPattern = /(\d+)\.\s*([^\n]+)\s*\((Đúng|Sai)\)/g
  const statements: { content: string; is_true: boolean }[] = []
  let statementMatch

  while ((statementMatch = statementPattern.exec(questionText)) !== null) {
    statements.push({
      content: statementMatch[2].trim(),
      is_true: statementMatch[3] === 'Đúng'
    })
  }

  // Extract correct answer (binary string like "101")
  const answerPattern = /Đáp án:\s*([01]+)/i
  const answerMatch = text.match(answerPattern)
  const correctAnswer = answerMatch ? answerMatch[1] : ''

  return {
    number: questionNumber,
    question: questionText.replace(statementPattern, '').trim(),
    format: 'true_false',
    options: { statements },
    correct_answer: correctAnswer
  }
}

function parseShortAnswerQuestion(text: string, questionNumber: number): ParsedQuestion | null {
  // Pattern for Short Answer: "Câu X: Question text\nĐáp án: Answer text"
  const saPattern = /Câu\s+(\d+):\s*([\s\S]*?)(?=Đáp án:|Câu\s+\d+:|$)/i
  const match = text.match(saPattern)

  if (!match) return null

  const questionText = match[2].trim()

  // Extract sample answer
  const answerPattern = /Đáp án:\s*([\s\S]*?)(?=Câu\s+\d+:|$)/i
  const answerMatch = text.match(answerPattern)

  return {
    number: questionNumber,
    question: questionText,
    format: 'short_answer',
    options: { sample_answer: answerMatch ? answerMatch[1].trim() : '' },
    correct_answer: 'N/A'
  }
}

async function parseExamFile(file: File): Promise<ParsedQuestion[]> {
  const questions: ParsedQuestion[] = []

  try {
    let text = ''

    if (file.type === 'application/pdf') {
      const arrayBuffer = await file.arrayBuffer()
      const data = await pdfParse(Buffer.from(arrayBuffer))
      text = data.text
    } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const arrayBuffer = await file.arrayBuffer()
      const result = await mammoth.extractRawText({ arrayBuffer })
      text = result.value
    } else {
      throw new Error('Unsupported file type')
    }

    // Split text into questions
    const questionBlocks = text.split(/Câu\s+\d+:/).slice(1)

    for (let i = 0; i < questionBlocks.length; i++) {
      const block = questionBlocks[i]
      const questionNumber = i + 1
      const fullQuestionText = `Câu ${questionNumber}:${block}`

      // Try to parse as different formats
      let parsedQuestion = parseMCQQuestion(fullQuestionText, questionNumber)

      if (!parsedQuestion) {
        parsedQuestion = parseTrueFalseQuestion(fullQuestionText, questionNumber)
      }

      if (!parsedQuestion) {
        parsedQuestion = parseShortAnswerQuestion(fullQuestionText, questionNumber)
      }

      if (parsedQuestion) {
        questions.push(parsedQuestion)
      }
    }

  } catch (error) {
    console.error('Error parsing file:', error)
    throw new Error('Không thể phân tích file đề thi')
  }

  return questions
}

export async function POST(request: Request) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'Thiếu file upload' }, { status: 400 })
    }

    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Chỉ hỗ trợ file PDF và Word (.docx)' }, { status: 400 })
    }

    // Parse the file
    const parsedQuestions = await parseExamFile(file)

    if (parsedQuestions.length === 0) {
      return NextResponse.json({ error: 'Không tìm thấy câu hỏi nào trong file' }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      questions: parsedQuestions,
      totalQuestions: parsedQuestions.length
    })

  } catch (error) {
    console.error('Parse exam file error:', error)
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Lỗi xử lý file'
    }, { status: 500 })
  }
}