-- Cho phép lưu đúng/sai (nhiều mệnh đề) và trả lời ngắn (đoạn văn) trong bảng questions.
-- Chạy trên Supabase SQL Editor nếu project đã deploy.

ALTER TABLE questions DROP CONSTRAINT IF EXISTS questions_correct_answer_check;

ALTER TABLE questions ADD CONSTRAINT questions_correct_answer_check
  CHECK (correct_answer IN ('A', 'B', 'C', 'D', 'N/A'));

-- mcq: trắc nghiệm 4 lựa chọn (mặc định cũ)
-- true_false: options JSONB chứa mảng statements { content, is_true }
-- short_answer: options JSONB chứa sample_answer (văn bản dài)
ALTER TABLE questions
  ADD COLUMN IF NOT EXISTS question_format TEXT NOT NULL DEFAULT 'mcq'
  CHECK (question_format IN ('mcq', 'true_false', 'short_answer'));

CREATE INDEX IF NOT EXISTS idx_questions_format ON questions(question_format);
