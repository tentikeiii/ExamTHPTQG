-- Add uploaded file support to tests table
-- Migration: 005_add_uploaded_file_to_tests.sql

ALTER TABLE tests
ADD COLUMN IF NOT EXISTS uploaded_file_url TEXT,
ADD COLUMN IF NOT EXISTS uploaded_file_name TEXT;

-- Add comment for documentation
COMMENT ON COLUMN tests.uploaded_file_url IS 'URL of uploaded exam file (PDF/Word)';
COMMENT ON COLUMN tests.uploaded_file_name IS 'Original filename of uploaded exam file';