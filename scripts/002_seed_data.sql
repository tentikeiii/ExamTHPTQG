-- Seed sample questions for Math
INSERT INTO questions (subject, topic, question, options, correct_answer, explanation) VALUES
('math', 'Đạo hàm', 'Tính đạo hàm của hàm số f(x) = x³ + 2x² - 5x + 1', '["3x² + 4x - 5", "3x² + 2x - 5", "x² + 4x - 5", "3x² + 4x + 5"]', 'A', 'Áp dụng công thức đạo hàm: (xⁿ)'' = n.xⁿ⁻¹'),
('math', 'Đạo hàm', 'Tìm giá trị lớn nhất của hàm số y = -x² + 4x - 3 trên đoạn [0, 3]', '["1", "0", "-3", "2"]', 'A', 'y'' = -2x + 4 = 0 => x = 2. y(2) = 1 là giá trị lớn nhất.'),
('math', 'Tích phân', 'Tính tích phân ∫(2x + 1)dx từ 0 đến 2', '["6", "4", "8", "5"]', 'A', '∫(2x + 1)dx = x² + x. Tại x=2: 4+2=6, tại x=0: 0'),
('math', 'Tích phân', 'Tính diện tích hình phẳng giới hạn bởi y = x² và trục Ox từ x = 0 đến x = 3', '["9", "27", "3", "6"]', 'A', 'S = ∫x²dx từ 0 đến 3 = [x³/3] = 27/3 = 9'),
('math', 'Hàm số', 'Hàm số y = x³ - 3x² + 2 đồng biến trên khoảng nào?', '["(-∞, 0) và (2, +∞)", "(0, 2)", "(-∞, +∞)", "(1, +∞)"]', 'A', 'y'' = 3x² - 6x = 3x(x-2) > 0 khi x < 0 hoặc x > 2'),
('math', 'Logarit', 'Giải phương trình log₂(x + 1) = 3', '["7", "8", "6", "9"]', 'A', 'log₂(x + 1) = 3 => x + 1 = 2³ = 8 => x = 7'),
('math', 'Logarit', 'Tính giá trị biểu thức log₃27 + log₂8', '["6", "5", "7", "8"]', 'A', 'log₃27 = log₃3³ = 3, log₂8 = log₂2³ = 3. Tổng = 6'),
('math', 'Số phức', 'Cho số phức z = 3 + 4i. Tính |z|', '["5", "7", "4", "3"]', 'A', '|z| = √(3² + 4²) = √25 = 5'),
('math', 'Số phức', 'Tìm phần thực của số phức z = (1 + i)²', '["0", "2", "1", "-1"]', 'A', '(1 + i)² = 1 + 2i + i² = 1 + 2i - 1 = 2i. Phần thực = 0'),
('math', 'Hình học', 'Cho hình chóp S.ABC có SA ⊥ (ABC), SA = 3, tam giác ABC vuông tại B với AB = 4, BC = 3. Tính thể tích khối chóp', '["6", "12", "18", "9"]', 'A', 'V = 1/3 × S(ABC) × SA = 1/3 × (1/2 × 4 × 3) × 3 = 6');

-- Seed sample questions for Physics
INSERT INTO questions (subject, topic, question, options, correct_answer, explanation) VALUES
('physics', 'Dao động điều hòa', 'Một vật dao động điều hòa với phương trình x = 5cos(2πt + π/3) cm. Biên độ dao động là', '["5 cm", "2π cm", "10 cm", "π/3 cm"]', 'A', 'Biên độ A là hệ số trước hàm cos, A = 5 cm'),
('physics', 'Dao động điều hòa', 'Chu kỳ dao động T và tần số f có mối quan hệ', '["T = 1/f", "T = f", "T = 2πf", "T = f²"]', 'A', 'Chu kỳ T là nghịch đảo của tần số f'),
('physics', 'Sóng cơ', 'Sóng cơ có tần số 50 Hz truyền trong môi trường với tốc độ 100 m/s. Bước sóng là', '["2 m", "5000 m", "0.5 m", "50 m"]', 'A', 'λ = v/f = 100/50 = 2 m'),
('physics', 'Sóng cơ', 'Điều kiện để có giao thoa sóng là hai nguồn phải', '["Cùng tần số, cùng phương dao động, độ lệch pha không đổi", "Cùng biên độ", "Cùng năng lượng", "Khác tần số"]', 'A', 'Hai nguồn kết hợp phải thỏa mãn 3 điều kiện trên'),
('physics', 'Dòng điện xoay chiều', 'Điện áp hiệu dụng U và điện áp cực đại U₀ có mối quan hệ', '["U = U₀/√2", "U = U₀", "U = 2U₀", "U = U₀²"]', 'A', 'U = U₀/√2 ≈ 0.707U₀'),
('physics', 'Dòng điện xoay chiều', 'Mạch RLC nối tiếp có R = 100Ω, Z_L = 200Ω, Z_C = 100Ω. Tổng trở của mạch là', '["100√2 Ω", "400 Ω", "200 Ω", "300 Ω"]', 'A', 'Z = √(R² + (Z_L - Z_C)²) = √(100² + 100²) = 100√2 Ω'),
('physics', 'Quang học', 'Hiện tượng tán sắc ánh sáng chứng tỏ', '["Chiết suất của môi trường phụ thuộc vào bước sóng ánh sáng", "Ánh sáng trắng là đơn sắc", "Tốc độ ánh sáng không đổi", "Ánh sáng không truyền trong chân không"]', 'A', 'Tán sắc xảy ra do chiết suất khác nhau với các bước sóng khác nhau'),
('physics', 'Lượng tử', 'Công thức tính năng lượng photon là', '["E = hf", "E = mc²", "E = 1/2mv²", "E = hc"]', 'A', 'E = hf = hc/λ, với h là hằng số Planck'),
('physics', 'Hạt nhân', 'Phản ứng phân hạch là phản ứng', '["Hạt nhân nặng vỡ thành các hạt nhân nhẹ hơn", "Các hạt nhân nhẹ kết hợp thành hạt nhân nặng hơn", "Hạt nhân phát ra tia gamma", "Hạt nhân hấp thụ electron"]', 'A', 'Phân hạch là quá trình hạt nhân nặng tách ra'),
('physics', 'Hạt nhân', 'Độ hụt khối của hạt nhân là', '["Hiệu số giữa tổng khối lượng các nucleon và khối lượng hạt nhân", "Khối lượng của hạt nhân", "Tổng khối lượng proton", "Tổng khối lượng neutron"]', 'A', 'Δm = Z.m_p + N.m_n - m_hn');

-- Seed sample questions for Chemistry
INSERT INTO questions (subject, topic, question, options, correct_answer, explanation) VALUES
('chemistry', 'Cấu tạo nguyên tử', 'Nguyên tử có Z = 11 thuộc chu kỳ và nhóm nào?', '["Chu kỳ 3, nhóm IA", "Chu kỳ 2, nhóm IA", "Chu kỳ 3, nhóm IIA", "Chu kỳ 2, nhóm IIA"]', 'A', 'Na (Z=11): 1s² 2s² 2p⁶ 3s¹ - 3 lớp electron, 1 electron lớp ngoài cùng'),
('chemistry', 'Cấu tạo nguyên tử', 'Ion nào sau đây có cấu hình electron của khí hiếm Ne?', '["Na⁺", "Mg", "Cl", "K⁺"]', 'A', 'Na⁺ có 10 electron giống Ne (1s² 2s² 2p⁶)'),
('chemistry', 'Liên kết hóa học', 'Liên kết cộng hóa trị là liên kết được tạo thành bởi', '["Sự góp chung electron", "Sự cho - nhận electron", "Lực hút tĩnh điện", "Sự trao đổi electron"]', 'A', 'Liên kết CHT hình thành khi các nguyên tử dùng chung electron'),
('chemistry', 'Phản ứng hóa học', 'Phản ứng tỏa nhiệt là phản ứng có', '["ΔH < 0", "ΔH > 0", "ΔH = 0", "ΔH ≥ 0"]', 'A', 'Phản ứng tỏa nhiệt giải phóng năng lượng, ΔH âm'),
('chemistry', 'Dung dịch', 'pH của dung dịch HCl 0.01M là', '["2", "1", "0.01", "12"]', 'A', '[H⁺] = 0.01M = 10⁻² M => pH = -log[H⁺] = 2'),
('chemistry', 'Dung dịch', 'Dung dịch có pH = 3 có tính', '["Axit", "Bazơ", "Trung tính", "Lưỡng tính"]', 'A', 'pH < 7 là môi trường axit'),
('chemistry', 'Điện hóa', 'Trong pin điện hóa, phản ứng oxi hóa xảy ra ở', '["Cực âm (anot)", "Cực dương (catot)", "Cả hai cực", "Không xảy ra"]', 'A', 'Anot là nơi xảy ra quá trình oxi hóa (mất electron)'),
('chemistry', 'Hữu cơ', 'Este có công thức phân tử C₄H₈O₂ có bao nhiêu đồng phân cấu tạo?', '["4", "3", "5", "6"]', 'A', 'HCOOC₃H₇ (2), CH₃COOC₂H₅ (1), C₂H₅COOCH₃ (1) = 4 đồng phân'),
('chemistry', 'Hữu cơ', 'Chất nào sau đây là amin bậc 2?', '["(CH₃)₂NH", "CH₃NH₂", "(CH₃)₃N", "C₆H₅NH₂"]', 'A', 'Amin bậc 2 có 2 gốc hydrocarbon gắn với N'),
('chemistry', 'Polime', 'Tơ nilon-6,6 được tổng hợp từ', '["Hexametylenđiamin và axit ađipic", "Caprolactam", "Axit aminocaproic", "Etylen glicol"]', 'A', 'Nilon-6,6 là polime trùng ngưng từ 2 monome có 6C');

-- Create sample tests
INSERT INTO tests (title, subject, question_ids, duration_minutes) 
SELECT 
  'Đề thi thử Toán số 1',
  'math',
  ARRAY(SELECT id FROM questions WHERE subject = 'math' LIMIT 10),
  90;

INSERT INTO tests (title, subject, question_ids, duration_minutes) 
SELECT 
  'Đề thi thử Vật lý số 1',
  'physics',
  ARRAY(SELECT id FROM questions WHERE subject = 'physics' LIMIT 10),
  50;

INSERT INTO tests (title, subject, question_ids, duration_minutes) 
SELECT 
  'Đề thi thử Hóa học số 1',
  'chemistry',
  ARRAY(SELECT id FROM questions WHERE subject = 'chemistry' LIMIT 10),
  50;

-- Add sample study materials
INSERT INTO materials (subject, topic, title, type, url, description) VALUES
('math', 'Đạo hàm', 'Lý thuyết Đạo hàm cơ bản', 'pdf', 'https://example.com/math/dao-ham.pdf', 'Tài liệu tổng hợp lý thuyết đạo hàm'),
('math', 'Đạo hàm', 'Video bài giảng Đạo hàm', 'video', 'https://www.youtube.com/watch?v=example1', 'Bài giảng chi tiết về đạo hàm'),
('math', 'Tích phân', 'Công thức Tích phân', 'note', 'https://example.com/math/tich-phan.pdf', 'Bảng công thức tích phân cơ bản'),
('physics', 'Dao động điều hòa', 'Lý thuyết Dao động điều hòa', 'pdf', 'https://example.com/physics/ddh.pdf', 'Tổng hợp lý thuyết dao động'),
('physics', 'Sóng cơ', 'Video Sóng cơ học', 'video', 'https://www.youtube.com/watch?v=example2', 'Bài giảng về sóng cơ'),
('chemistry', 'Cấu tạo nguyên tử', 'Lý thuyết Nguyên tử', 'pdf', 'https://example.com/chem/nguyen-tu.pdf', 'Cấu tạo nguyên tử và bảng tuần hoàn'),
('chemistry', 'Hữu cơ', 'Sơ đồ Hóa hữu cơ', 'note', 'https://example.com/chem/huu-co.pdf', 'Sơ đồ tư duy hóa hữu cơ');
