export type Subject = 'math' | 'physics' | 'chemistry' | 'biology' | 'literature' | 'history' | 'geography' | 'civics' | 'english'
export type UserRole = 'admin' | 'student'
export type MaterialType = 'pdf' | 'video' | 'note'
export type AccountStatus = 'active' | 'locked'
export type MaterialCategory = 'theory' | 'exam_practice' | 'formula' | 'sample_exercise'

export const SUBJECT_LABELS: Record<Subject, string> = {
  math: 'Toán học',
  physics: 'Vật lý',
  chemistry: 'Hóa học',
  biology: 'Sinh học',
  literature: 'Ngữ văn',
  history: 'Lịch sử',
  geography: 'Địa lý',
  civics: 'Giáo dục công dân',
  english: 'Tiếng Anh',
}

export const THPTQG_SUBJECTS: Subject[] = ['math', 'physics', 'chemistry', 'biology', 'literature', 'history', 'geography', 'civics', 'english']

export interface Profile {
  id: string
  email: string
  role: UserRole
  full_name?: string | null
  account_status?: AccountStatus
  is_premium?: boolean
  last_active_at?: string
  created_at: string
}

export type QuestionFormat = 'mcq' | 'true_false' | 'short_answer'

/** Trắc nghiệm 4 lựa chọn */
export type McqOptions = {
  A: string
  B: string
  C: string
  D: string
}

/** Nhiều mệnh đề, mỗi mệnh Đúng hoặc Sai (đáp án mẫu) */
export type TrueFalseStatement = {
  content: string
  is_true: boolean
}

export type TrueFalseOptions = {
  statements: TrueFalseStatement[]
}

export type ShortAnswerOptions = {
  sample_answer: string
}

export type QuestionOptions = McqOptions | TrueFalseOptions | ShortAnswerOptions

export interface Question {
  id: string
  subject: Subject
  topic: string
  question: string
  /** mcq: A–D | true_false: statements | short_answer: sample_answer */
  options: QuestionOptions
  question_format?: QuestionFormat
  correct_answer: 'A' | 'B' | 'C' | 'D' | 'N/A'
  explanation?: string
  difficulty?: 'easy' | 'medium' | 'hard'
  question_number?: number
  thptqg_compliant?: boolean
  created_at: string
}

export interface Test {
  id: string
  title: string
  subject: Subject
  question_ids: string[]
  duration_minutes: number
  difficulty?: 'easy' | 'medium' | 'hard'
  status?: 'draft' | 'published' | 'archived'
  is_thptqg_format?: boolean
  total_questions?: number
  uploaded_file_url?: string
  uploaded_file_name?: string
  created_at: string
}

export interface Attempt {
  id: string
  user_id: string
  test_id: string
  answers: Record<string, string>
  flagged_questions: string[]
  time_per_question: Record<string, number>
  score?: number
  total_questions?: number
  correct_count?: number
  started_at: string
  completed_at?: string
  created_at: string
}

export interface AttemptWithTest extends Attempt {
  test: Test
}

export interface Material {
  id: string
  subject: Subject
  topic: string
  title: string
  type: MaterialType
  category?: MaterialCategory
  url: string
  description?: string
  created_at: string
}

export interface UniversityProgram {
  id: string
  year: number
  school_name: string
  major_name: string
  admission_block: 'A00' | 'A01' | 'D01'
  benchmark_score: number
  city?: string
}

export interface TestResult {
  attempt: Attempt
  test: Test
  questions: Question[]
  analysis: {
    totalQuestions: number
    correctCount: number
    incorrectCount: number
    skippedCount: number
    score: number
    timeSpent: number
    topicBreakdown: Record<string, { correct: number; total: number }>
  }
}
