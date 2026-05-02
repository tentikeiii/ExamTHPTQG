-- =========================================================
-- Production upgrade (non-breaking)
-- =========================================================

-- 1) Profiles: account governance and premium plans
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'locked')),
  ADD COLUMN IF NOT EXISTS is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_profiles_status ON profiles(account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_premium ON profiles(is_premium);

-- 2) Questions/Tests: difficulty and taxonomy
ALTER TABLE questions
  ADD COLUMN IF NOT EXISTS difficulty TEXT NOT NULL DEFAULT 'medium'
    CHECK (difficulty IN ('easy', 'medium', 'hard'));

ALTER TABLE tests
  ADD COLUMN IF NOT EXISTS difficulty TEXT NOT NULL DEFAULT 'medium'
    CHECK (difficulty IN ('easy', 'medium', 'hard')),
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published', 'archived'));

CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON questions(difficulty);
CREATE INDEX IF NOT EXISTS idx_tests_status ON tests(status);

-- 3) Materials: LMS folder structure
ALTER TABLE materials
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'theory'
    CHECK (category IN ('theory', 'exam_practice', 'formula', 'sample_exercise'));

CREATE INDEX IF NOT EXISTS idx_materials_category ON materials(category);

-- 4) Learning tracking
CREATE TABLE IF NOT EXISTS learning_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (subject IN ('math', 'physics', 'chemistry')),
  module_type TEXT NOT NULL CHECK (module_type IN ('theory', 'exam_practice', 'formula', 'sample_exercise', 'test')),
  duration_minutes INTEGER NOT NULL DEFAULT 0 CHECK (duration_minutes >= 0),
  progress_percent INTEGER NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE learning_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "Users can insert own learning sessions" ON learning_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY IF NOT EXISTS "Users can view own learning sessions" ON learning_sessions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY IF NOT EXISTS "Admin can view all learning sessions" ON learning_sessions
  FOR SELECT USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE INDEX IF NOT EXISTS idx_learning_sessions_user ON learning_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_sessions_subject ON learning_sessions(subject);

-- 5) AI supervision and tuning
CREATE TABLE IF NOT EXISTS ai_scoring_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sort_mode TEXT NOT NULL DEFAULT 'closest_score'
    CHECK (sort_mode IN ('closest_score', 'highest_benchmark_first')),
  danger_threshold NUMERIC(4,2) NOT NULL DEFAULT 0.50,
  fit_threshold NUMERIC(4,2) NOT NULL DEFAULT 2.00,
  updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE ai_scoring_configs ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "Admin can manage ai config" ON ai_scoring_configs
  FOR ALL USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY IF NOT EXISTS "Authenticated can read ai config" ON ai_scoring_configs
  FOR SELECT TO authenticated USING (true);

INSERT INTO ai_scoring_configs (sort_mode, danger_threshold, fit_threshold)
SELECT 'closest_score', 0.50, 2.00
WHERE NOT EXISTS (SELECT 1 FROM ai_scoring_configs);

CREATE TABLE IF NOT EXISTS ai_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE ai_audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "Admin can read ai audit logs" ON ai_audit_logs
  FOR SELECT USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY IF NOT EXISTS "Admin can insert ai audit logs" ON ai_audit_logs
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- 6) University programs for recommendation engine
CREATE TABLE IF NOT EXISTS university_programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  year INTEGER NOT NULL CHECK (year >= 2020),
  school_name TEXT NOT NULL,
  major_name TEXT NOT NULL,
  admission_block TEXT NOT NULL CHECK (admission_block IN ('A00', 'A01', 'D01')),
  benchmark_score NUMERIC(4,2) NOT NULL CHECK (benchmark_score BETWEEN 0 AND 30),
  city TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE university_programs ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "Authenticated can read university programs" ON university_programs
  FOR SELECT TO authenticated USING (true);
CREATE POLICY IF NOT EXISTS "Admin can modify university programs" ON university_programs
  FOR ALL USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE INDEX IF NOT EXISTS idx_university_programs_lookup
  ON university_programs(year, admission_block, benchmark_score);
CREATE INDEX IF NOT EXISTS idx_university_programs_major
  ON university_programs(major_name);

INSERT INTO university_programs (year, school_name, major_name, admission_block, benchmark_score, city) VALUES
  (2026, 'Học viện Công nghệ Bưu chính Viễn thông (PTIT)', 'Báo chí', 'A00', 25.00, 'Hà Nội'),
  (2026, 'Học viện Công nghệ Bưu chính Viễn thông (PTIT)', 'Công nghệ thông tin', 'A00', 27.10, 'Hà Nội'),
  (2026, 'Học viện Công nghệ Bưu chính Viễn thông (PTIT)', 'Công nghệ thông tin', 'A01', 27.25, 'Hà Nội'),
  (2026, 'ĐH Bách khoa Hà Nội', 'Khoa học máy tính', 'A00', 28.15, 'Hà Nội'),
  (2026, 'ĐH Bách khoa Hà Nội', 'Kỹ thuật điều khiển và tự động hóa', 'A00', 27.40, 'Hà Nội'),
  (2026, 'ĐH Bách khoa Hà Nội', 'Kỹ thuật điện tử - viễn thông', 'A01', 27.05, 'Hà Nội'),
  (2026, 'ĐH Công nghệ - ĐHQGHN', 'Khoa học máy tính', 'A00', 27.80, 'Hà Nội'),
  (2026, 'ĐH Công nghệ - ĐHQGHN', 'Kỹ thuật máy tính', 'A01', 27.20, 'Hà Nội'),
  (2026, 'ĐH Kinh tế Quốc dân', 'Kinh tế số', 'A01', 26.30, 'Hà Nội'),
  (2026, 'ĐH Kinh tế Quốc dân', 'Thương mại điện tử', 'D01', 26.10, 'Hà Nội'),
  (2026, 'ĐH Ngoại thương', 'Kinh tế đối ngoại', 'A01', 27.30, 'Hà Nội'),
  (2026, 'ĐH Ngoại thương', 'Kinh doanh quốc tế', 'D01', 27.00, 'Hà Nội'),
  (2026, 'ĐH Xây dựng Hà Nội', 'Kỹ thuật xây dựng', 'A00', 23.80, 'Hà Nội'),
  (2026, 'ĐH Giao thông Vận tải', 'Logistics và quản lý chuỗi cung ứng', 'A01', 24.95, 'Hà Nội'),
  (2026, 'ĐH Sư phạm Hà Nội', 'Sư phạm Toán học', 'A00', 25.40, 'Hà Nội'),
  (2026, 'ĐH Sư phạm Hà Nội', 'Sư phạm Vật lý', 'A00', 24.80, 'Hà Nội'),
  (2026, 'ĐH Khoa học Tự nhiên - ĐHQGHN', 'Hóa học', 'A00', 24.60, 'Hà Nội'),
  (2026, 'ĐH Khoa học Tự nhiên - ĐHQGHN', 'Vật lý học', 'A00', 24.20, 'Hà Nội'),
  (2026, 'ĐH Bách khoa - ĐHQG TP.HCM', 'Khoa học máy tính', 'A00', 27.95, 'TP.HCM'),
  (2026, 'ĐH Bách khoa - ĐHQG TP.HCM', 'Kỹ thuật điện - điện tử', 'A00', 26.90, 'TP.HCM'),
  (2026, 'ĐH Khoa học Tự nhiên - ĐHQG TP.HCM', 'Công nghệ thông tin', 'A01', 26.70, 'TP.HCM'),
  (2026, 'ĐH Khoa học Tự nhiên - ĐHQG TP.HCM', 'Hóa học', 'A00', 24.50, 'TP.HCM'),
  (2026, 'ĐH Sư phạm TP.HCM', 'Sư phạm Toán', 'A00', 25.10, 'TP.HCM'),
  (2026, 'ĐH Sư phạm Kỹ thuật TP.HCM', 'Công nghệ kỹ thuật ô tô', 'A00', 25.70, 'TP.HCM'),
  (2026, 'ĐH Ngân hàng TP.HCM', 'Tài chính - Ngân hàng', 'A01', 24.60, 'TP.HCM'),
  (2026, 'ĐH Mở TP.HCM', 'Quản trị kinh doanh', 'D01', 23.20, 'TP.HCM'),
  (2026, 'ĐH Luật TP.HCM', 'Luật', 'D01', 26.20, 'TP.HCM'),
  (2026, 'ĐH Y Dược TP.HCM', 'Dược học', 'A00', 25.80, 'TP.HCM'),
  (2026, 'ĐH Cần Thơ', 'Công nghệ thông tin', 'A00', 24.10, 'Cần Thơ'),
  (2026, 'ĐH Cần Thơ', 'Kinh doanh quốc tế', 'D01', 23.90, 'Cần Thơ'),
  (2025, 'Học viện Công nghệ Bưu chính Viễn thông (PTIT)', 'Báo chí', 'A00', 24.85, 'Hà Nội'),
  (2025, 'Học viện Công nghệ Bưu chính Viễn thông (PTIT)', 'Công nghệ thông tin', 'A00', 26.80, 'Hà Nội'),
  (2025, 'ĐH Bách khoa Hà Nội', 'Khoa học máy tính', 'A00', 27.90, 'Hà Nội'),
  (2025, 'ĐH Công nghệ - ĐHQGHN', 'Kỹ thuật máy tính', 'A01', 26.90, 'Hà Nội'),
  (2025, 'ĐH Kinh tế Quốc dân', 'Kinh tế số', 'A01', 26.00, 'Hà Nội'),
  (2025, 'ĐH Ngoại thương', 'Kinh tế đối ngoại', 'D01', 26.85, 'Hà Nội'),
  (2025, 'ĐH Giao thông Vận tải', 'Logistics và quản lý chuỗi cung ứng', 'A01', 24.70, 'Hà Nội'),
  (2025, 'ĐH Bách khoa - ĐHQG TP.HCM', 'Khoa học máy tính', 'A00', 27.60, 'TP.HCM'),
  (2025, 'ĐH Khoa học Tự nhiên - ĐHQG TP.HCM', 'Công nghệ thông tin', 'A01', 26.30, 'TP.HCM'),
  (2025, 'ĐH Mở TP.HCM', 'Quản trị kinh doanh', 'D01', 23.00, 'TP.HCM'),
  (2025, 'ĐH Luật Hà Nội', 'Luật kinh tế', 'D01', 25.40, 'Hà Nội'),
  (2025, 'ĐH Cần Thơ', 'Công nghệ thông tin', 'A00', 24.00, 'Cần Thơ')
ON CONFLICT DO NOTHING;
