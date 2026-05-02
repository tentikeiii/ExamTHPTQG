import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Load .env.local
try {
  const envFile = readFileSync(resolve(process.cwd(), '.env.local'), 'utf-8')
  for (const line of envFile.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex === -1) continue
    const key = trimmed.slice(0, eqIndex).trim()
    const value = trimmed.slice(eqIndex + 1).trim()
    if (key && !process.env[key]) process.env[key] = value
  }
} catch {}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE) {
  console.error('Thiếu biến môi trường SUPABASE_URL hoặc SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const SCHOOLS = [
  { name: 'Đại học Bách Khoa HCM', slug: 'dai-hoc-bach-khoa-hcm-QSB', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Kinh tế TP.HCM', slug: 'dai-hoc-kinh-te-tphcm-KSA', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Y Dược TP.HCM', slug: 'dai-hoc-y-duoc-tphcm-YDS', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Sư phạm TP.HCM', slug: 'dai-hoc-su-pham-tphcm-SPS', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Tôn Đức Thắng', slug: 'dai-hoc-ton-duc-thang-DTT', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Khoa học Tự nhiên HCM', slug: 'dai-hoc-khoa-hoc-tu-nhien-tphcm-QST', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Khoa học Xã hội và Nhân văn HCM', slug: 'dai-hoc-khoa-hoc-xa-hoi-va-nhan-van-tphcm-QSX', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Công nghệ Thông tin HCM', slug: 'dai-hoc-cong-nghe-thong-tin-dhqg-tphcm-QSC', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Kinh tế Luật HCM', slug: 'dai-hoc-kinh-te-luat-tphcm-QSK', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Quốc tế HCM', slug: 'dai-hoc-quoc-te-dhqg-tphcm-QSQ', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Nông Lâm TP.HCM', slug: 'dai-hoc-nong-lam-tphcm-NLS', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Công nghiệp TP.HCM', slug: 'dai-hoc-cong-nghiep-tphcm-IUH', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Ngân hàng TP.HCM', slug: 'dai-hoc-ngan-hang-tphcm-NHS', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Mở TP.HCM', slug: 'dai-hoc-mo-tphcm-MBS', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Luật TP.HCM', slug: 'dai-hoc-luat-tphcm-LPS', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Tài chính Marketing', slug: 'dai-hoc-tai-chinh-marketing-DMS', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Sài Gòn', slug: 'dai-hoc-sai-gon-SGD', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Công thương TP.HCM', slug: 'dai-hoc-cong-thuong-tphcm-DCT', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Văn Lang', slug: 'dai-hoc-van-lang-DVL', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Nguyễn Tất Thành', slug: 'dai-hoc-nguyen-tat-thanh-NTT', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Hoa Sen', slug: 'dai-hoc-hoa-sen-HSU', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Kinh tế Tài chính TP.HCM', slug: 'dai-hoc-kinh-te-tai-chinh-tphcm-UEF', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Công nghệ TP.HCM', slug: 'dai-hoc-cong-nghe-tphcm-DKC', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Quốc tế Hồng Bàng', slug: 'dai-hoc-quoc-te-hong-bang-HIU', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Y khoa Phạm Ngọc Thạch', slug: 'dai-hoc-y-khoa-pham-ngoc-thach-TYS', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Khoa học Sức khỏe HCM', slug: 'dai-hoc-khoa-hoc-suc-khoe-tphcm-QSY', city: 'TP. Hồ Chí Minh' },
  { name: 'Học viện Hàng không Việt Nam', slug: 'hoc-vien-hang-khong-viet-nam-HHK', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học Giao thông Vận tải HCM', slug: 'dai-hoc-giao-thong-van-tai-tphcm-GTS', city: 'TP. Hồ Chí Minh' },
  { name: 'Học viện BCVT cơ sở HCM', slug: 'hoc-vien-cong-nghe-buu-chinh-vien-thong-phia-nam-BVS', city: 'TP. Hồ Chí Minh' },
  { name: 'Đại học FPT', slug: 'dai-hoc-fpt-FPT', city: 'TP. Hồ Chí Minh' },
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function detectMethod(text) {
  const t = text.toLowerCase()
  if (t.includes('đánh giá năng lực') || t.includes('đgnl')) return 'DGNL'
  if (t.includes('học bạ')) return 'HOC_BA'
  if (t.includes('thi thpt') || t.includes('tốt nghiệp thpt')) return 'THPTQG'
  return 'OTHER'
}

async function fetchSchoolData(school) {
  const url = `https://diemthi.tuyensinh247.com/diem-chuan/${school.slug}.html`
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })
    const html = await res.text()
    const records = []

    const segmentRegex = /<h(?:3|4)[^>]*>(.*?)<\/h(?:3|4)>[\s\S]*?<table[^>]*>([\s\S]*?)<\/table>/gi
    let segmentMatch

    while ((segmentMatch = segmentRegex.exec(html)) !== null) {
      const headingText = segmentMatch[1].replace(/<[^>]+>/g, '').trim()
      const tableContent = segmentMatch[2]
      const method = detectMethod(headingText)

      const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
      let rowMatch
      let rowIndex = 0

      while ((rowMatch = rowRegex.exec(tableContent)) !== null) {
        if (rowIndex++ === 0) continue // skip header

        const cells = []
        const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi
        let cellMatch
        while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
          cells.push(cellMatch[1].replace(/<[^>]+>/g, '').trim())
        }

        if (cells.length < 3) continue

        const majorName = cells[0]
        const score = parseFloat(cells[2].replace(',', '.'))
        if (!majorName || isNaN(score)) continue

        const blocks = cells[1].split(/[,;/]/).map((b) => b.trim()).filter(Boolean)
        for (const block of blocks) {
          records.push({
            year: 2024,
            school_name: school.name,
            major_name: majorName,
            admission_block: block,
            benchmark_score: score,
            admission_method: method,
            city: school.city,
          })
        }
      }
    }

    return records
  } catch (err) {
    console.error(`Lỗi khi crawl ${school.name}: ${err.message}`)
    return []
  }
}

async function main() {
  console.log(`Bắt đầu thu thập dữ liệu cho ${SCHOOLS.length} trường...\n`)
  let totalInserted = 0

  for (const school of SCHOOLS) {
    process.stdout.write(`Đang xử lý: ${school.name}... `)
    const records = await fetchSchoolData(school)

    if (records.length === 0) {
      console.log('không tìm thấy dữ liệu.')
      await sleep(500)
      continue
    }

    // Dedup
    const seen = new Set()
    const unique = records.filter((r) => {
      const key = `${r.school_name}|${r.major_name}|${r.admission_block}|${r.admission_method}|${r.year}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

    // Upsert theo batch 100
    for (let i = 0; i < unique.length; i += 100) {
      const batch = unique.slice(i, i + 100)
      const { error } = await supabase
        .from('university_programs')
        .upsert(batch, {
          onConflict: 'school_name,major_name,admission_block,admission_method,year',
        })
      if (error) console.error(`\nLỗi insert: ${error.message}`)
    }

    console.log(`thành công ${unique.length} bản ghi (${records.length - unique.length} trùng).`)
    totalInserted += unique.length
    await sleep(1000)
  }

  console.log(`\nHoàn tất! Tổng cộng: ${totalInserted} bản ghi.`)
}

main().catch((err) => {
  console.error('Tiến trình thất bại:', err.message)
  process.exit(1)
})
