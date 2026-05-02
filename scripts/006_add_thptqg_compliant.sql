-- Add thptqg_compliant column to questions table
-- Add is_thptqg_format column to tests table
-- Migration: 006_add_thptqg_compliant.sql

ALTER TABLE questions
ADD COLUMN IF NOT EXISTS thptqg_compliant BOOLEAN NOT NULL DEFAULT FALSE;

-- Add comment for documentation
COMMENT ON COLUMN questions.thptqg_compliant IS 'Whether this question follows THPT QG format standards';

CREATE INDEX IF NOT EXISTS idx_questions_thptqg_compliant ON questions(thptqg_compliant);

-- Add is_thptqg_format column to tests table
ALTER TABLE tests
ADD COLUMN IF NOT EXISTS is_thptqg_format BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN tests.is_thptqg_format IS 'Whether this test follows THPT QG format standards';

CREATE INDEX IF NOT EXISTS idx_tests_is_thptqg_format ON tests(is_thptqg_format);

-- Add total_questions column to tests table
ALTER TABLE tests
ADD COLUMN IF NOT EXISTS total_questions INTEGER;

COMMENT ON COLUMN tests.total_questions IS 'Total number of questions in this test';