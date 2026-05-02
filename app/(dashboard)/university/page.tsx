"use client"

import { useState, useMemo, useRef, useEffect } from "react"
import { Search, ChevronDown, X, GraduationCap, BookOpen, Brain, Target, FileText } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"

// ─── Types ───────────────────────────────────────────────────────────────────

interface ProgramRow {
  id: string
  year: number
  school_name: string
  major_name: string
  admission_block: string
  benchmark_score: number
  city: string | null
}

type AdmissionMethod = "all" | "THPTQG" | "DGNL" | "HB"

interface SearchableSelectProps {
  options: string[]
  value: string
  onChange: (val: string) => void
  placeholder: string
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const normalizeMajor = (name: string) =>
  name.trim().replace(/\s+/g, " ").replace(/^(ngành|Ngành)\s+/i, "")

const getMethod = (block: string): AdmissionMethod => {
  if (block === "DGNL" || block.startsWith("DGNL")) return "DGNL"
  if (block.startsWith("HB") || block === "HB") return "HB"
  return "THPTQG"
}

const isDgnlScore = (block: string, score: number) =>
  block === "DGNL" || score > 40

// ─── Constants ────────────────────────────────────────────────────────────────

const METHOD_META: Record<AdmissionMethod, { label: string; icon: React.ReactNode }> = {
  all:    { label: "Tất cả", icon: null },
  THPTQG: { label: "Thi THPT QG", icon: <GraduationCap className="w-3.5 h-3.5" /> },
  DGNL:   { label: "Đánh giá NL", icon: <Target className="w-3.5 h-3.5" /> },
  HB:     { label: "Xét học bạ", icon: <FileText className="w-3.5 h-3.5" /> },
}

const BLOCK_COLOR: Record<string, { color: string; bgColor: string; borderColor: string }> = {
  A00:  { color: "text-blue-700 dark:text-blue-300",   bgColor: "bg-blue-50 dark:bg-blue-950",   borderColor: "border-blue-200 dark:border-blue-800" },
  A01:  { color: "text-green-700 dark:text-green-300", bgColor: "bg-green-50 dark:bg-green-950", borderColor: "border-green-200 dark:border-green-800" },
  D01:  { color: "text-purple-700 dark:text-purple-300", bgColor: "bg-purple-50 dark:bg-purple-950", borderColor: "border-purple-200 dark:border-purple-800" },
  DGNL: { color: "text-orange-700 dark:text-orange-300", bgColor: "bg-orange-50 dark:bg-orange-950", borderColor: "border-orange-200 dark:border-orange-800" },
  HB:   { color: "text-pink-700 dark:text-pink-300",   bgColor: "bg-pink-50 dark:bg-pink-950",   borderColor: "border-pink-200 dark:border-pink-800" },
}

const getBlockColor = (block: string) =>
  BLOCK_COLOR[block] ?? BLOCK_COLOR[Object.keys(BLOCK_COLOR).find(k => block.startsWith(k)) ?? ""] ?? {
    color: "text-gray-700", bgColor: "bg-gray-50", borderColor: "border-gray-200"
  }

// ─── Components ───────────────────────────────────────────────────────────────

function SearchableSelect({ options, value, onChange, placeholder }: SearchableSelectProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const ref = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(
    () => options.filter(o => o.toLowerCase().includes(search.toLowerCase())).slice(0, 100),
    [options, search]
  )

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false); setSearch("")
      }
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])
  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 50) }, [open])
return (
    <div ref={ref} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={cn(
          "w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md border text-sm text-left h-9",
          "bg-background hover:bg-muted/50 transition-colors",
          open ? "border-primary ring-1 ring-primary/20" : "border-input"
        )}
      >
        <span className={cn("truncate", value ? "text-foreground" : "text-muted-foreground")}>
          {value || placeholder}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {value && (
            <span role="button" onClick={e => { e.stopPropagation(); onChange("") }}
              className="text-muted-foreground hover:text-foreground p-0.5 rounded">
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronDown className={cn("w-4 h-4 text-muted-foreground transition-transform", open && "rotate-180")} />
        </div>
      </button>

      {open && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 rounded-md border border-border bg-popover shadow-lg overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
            <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <input ref={inputRef} value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Nhập để tìm kiếm..."
              className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground" />
          </div>
          <div className="max-h-60 overflow-y-auto">
            {filtered.length === 0
              ? <div className="py-6 text-center text-sm text-muted-foreground">Không tìm thấy kết quả</div>
              : filtered.map(opt => (
                <button key={opt} type="button"
                  onClick={() => { onChange(opt); setOpen(false); setSearch("") }}
                  className={cn("w-full text-left px-3 py-2.5 flex items-center gap-3 hover:bg-muted/60 transition-colors text-sm", value === opt && "bg-primary/5")}>
                  <span className={cn("truncate", value === opt ? "text-primary font-medium" : "text-foreground")}>{opt}</span>
                  {value === opt && <span className="ml-auto text-primary shrink-0">✓</span>}
                </button>
              ))
            }
          </div>
        </div>
      )}
    </div>
  )
}

function ScoreBadge({ score, block, userScore }: { score: number; block: string; userScore?: number }) {
  const colors = getBlockColor(block)
  const isDgnl = isDgnlScore(block, score)
  const margin = isDgnl ? 50 : 1.5
  const passed = userScore !== undefined && userScore >= score
  const close = userScore !== undefined && !passed && userScore >= score - margin
  const method = getMethod(block)

  return (
    <div className={cn("inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs font-medium", colors.bgColor, colors.borderColor, colors.color)}>
      {METHOD_META[method]?.icon}
      <span className="font-mono font-semibold">{score.toFixed(isDgnl ? 0 : 2)}</span>
      <span className="opacity-70">|</span>
      <span className="truncate max-w-[120px]">{block}</span>
      {passed && <span className="ml-0.5 text-green-600 dark:text-green-400 font-bold">✓</span>}
      {close && <span className="ml-0.5 text-amber-600 dark:text-amber-400" title="Gần đạt">~</span>}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function UniversityScoreSearch() {
  const [programs, setPrograms] = useState<ProgramRow[]>([])
  const [majors, setMajors] = useState<string[]>([])
  const [schools, setSchools] = useState<string[]>([])
  const [years, setYears] = useState<number[]>([])
  const [blocks, setBlocks] = useState<string[]>([]) // dynamic from data

  const [selectedMajor, setSelectedMajor] = useState("")
const [selectedSchool, setSelectedSchool] = useState("")
  const [selectedMethod, setSelectedMethod] = useState<AdmissionMethod>("all")
  const [selectedBlock, setSelectedBlock] = useState("all")
  const [selectedYear, setSelectedYear] = useState<"all" | number>("all")
  const [score, setScore] = useState("")
  const [sortBy, setSortBy] = useState<"score_asc" | "score_desc" | "school">("score_asc")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      const supabase = createClient()
      let allData: ProgramRow[] = []
      let from = 0
      const step = 1000

      try {
        while (true) {
          const { data, error } = await supabase
            .from("university_programs")
            .select("id, year, school_name, major_name, admission_block, benchmark_score, city")
            .order("benchmark_score", { ascending: true })
            .range(from, from + step - 1)

          if (error) throw error
          if (!data || data.length === 0) break
          allData = [...allData, ...data]
          from += step
          if (data.length < step) break
        }

        if (cancelled) return

        const normalized = allData.map(item => ({
          ...item,
          benchmark_score: typeof item.benchmark_score === "string" ? Number(item.benchmark_score) : item.benchmark_score,
          major_name: normalizeMajor(item.major_name),
        }))

        setPrograms(normalized)
        setMajors(Array.from(new Set(normalized.map(p => p.major_name))).sort())
        setSchools(Array.from(new Set(normalized.map(p => p.school_name))).sort())

        // Lấy tổ hợp động từ data, loại DGNL và HB-prefix ra
        const rawBlocks = Array.from(new Set(
          normalized
            .filter(p => getMethod(p.admission_block) === "THPTQG")
            .map(p => p.admission_block)
        )).sort()
        setBlocks(rawBlocks)

        const availableYears = Array.from(new Set(normalized.map(p => p.year))).sort((a, b) => b - a)
        setYears(availableYears)
        if (availableYears.length > 0) setSelectedYear(availableYears[0])
      } catch (err) {
        if (!cancelled) setError((err as Error).message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  // Reset block khi đổi method
  useEffect(() => { setSelectedBlock("all") }, [selectedMethod])

  const userScore = useMemo(() => {
    const p = parseFloat(score)
    return Number.isFinite(p) ? p : undefined
  }, [score])
  const results = useMemo(() => {
    let filtered = programs.filter(p => {
      if (selectedSchool && p.school_name !== selectedSchool) return false
      if (selectedMajor && p.major_name !== selectedMajor) return false
      if (selectedYear !== "all" && p.year !== selectedYear) return false

      // Lọc phương thức
      if (selectedMethod !== "all" && getMethod(p.admission_block) !== selectedMethod) return false

      // Lọc tổ hợp (chỉ khi THPTQG hoặc HB, không áp dụng cho DGNL)
      if (selectedBlock !== "all" && selectedMethod !== "DGNL" && p.admission_block !== selectedBlock) return false

      return true
    })

    if (userScore !== undefined) {
      filtered = filtered.filter(p => {
        const isDgnl = isDgnlScore(p.admission_block, p.benchmark_score)
        return p.benchmark_score <= userScore + (isDgnl ? 50 : 5)
      })
    }

    return filtered
      .map(p => ({ program: p, passed: userScore !== undefined ? userScore >= p.benchmark_score : false }))
      .sort((a, b) => {
        if (sortBy === "score_asc") return a.program.benchmark_score - b.program.benchmark_score
        if (sortBy === "score_desc") return b.program.benchmark_score - a.program.benchmark_score
        const s = a.program.school_name.localeCompare(b.program.school_name)
        if (s !== 0) return s
        const m = a.program.major_name.localeCompare(b.program.major_name)
        if (m !== 0) return m
        return b.program.year - a.program.year
      })
  }, [programs, selectedMethod, selectedBlock, selectedMajor, selectedSchool, selectedYear, userScore, sortBy])

  const btnClass = (active: boolean) => cn(
    "px-3 py-1.5 rounded-md border text-xs font-medium transition",
    active ? "border-primary bg-primary/10 text-primary" : "bg-background border-input hover:bg-muted/50"
  )
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <GraduationCap className="w-5 h-5 text-primary" />
              <h2 className="font-semibold text-foreground">Tra cứu điểm chuẩn đại học</h2>
            </div>
            <p className="text-sm text-muted-foreground">Hệ thống tra cứu điểm THPTQG, ĐGNL và Học bạ.</p>
          </div>
          <div className="text-sm text-muted-foreground">
            {loading ? "Đang tải dữ liệu..." : `${programs.length} chương trình sẵn sàng`}
          </div>
        </div>

        {/* Score input */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Nhập điểm của bạn</label>
            <Input type="number" max={1200} step={0.1} placeholder="VD: 26.5 hoặc 850"
              value={score} onChange={e => setScore(e.target.value)} className="h-9 text-sm" />
          </div>
        </div>

        {/* Phương thức xét tuyển */}
        <div className="space-y-2 pt-3 border-t border-border">
          <label className="text-xs text-muted-foreground font-medium">Phương thức xét tuyển</label>
          <div className="flex flex-wrap gap-2">
            {(["all", "THPTQG", "DGNL", "HB"] as AdmissionMethod[]).map(m => (
              <button key={m} onClick={() => setSelectedMethod(m)} className={btnClass(selectedMethod === m)}>
                <span className="flex items-center gap-1.5">
                  {METHOD_META[m].icon}
                  {METHOD_META[m].label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Tổ hợp môn — chỉ hiện khi không phải DGNL */}
        {selectedMethod !== "DGNL" && (
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground font-medium">Tổ hợp môn</label>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setSelectedBlock("all")} className={btnClass(selectedBlock === "all")}>Tất cả</button>
              {blocks.map(b => (
                <button key={b} onClick={() => setSelectedBlock(b)} className={btnClass(selectedBlock === b)}>{b}</button>
              ))}
            </div>
          </div>
        )}

        {/* Trường + Ngành */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-border">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Trường Đại học</label>
            <SearchableSelect options={schools} value={selectedSchool} onChange={setSelectedSchool} placeholder="Tất cả trường..." />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Ngành học</label>
            <SearchableSelect options={majors} value={selectedMajor} onChange={setSelectedMajor} placeholder="Tất cả ngành học..." />
          </div>
        </div>

        {/* Năm + Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-border">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Năm xét tuyển</label>
            <select value={selectedYear}
              onChange={e => setSelectedYear(e.target.value === "all" ? "all" : Number(e.target.value))}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
              <option value="all">Tất cả các năm</option>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Sắp xếp theo</label>
            <select value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
              <option value="score_asc">Điểm thấp → cao</option>
              <option value="score_desc">Điểm cao → thấp</option>
              <option value="school">Tên trường A-Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="text-center py-12 text-muted-foreground text-sm">
          Đang tải {programs.length > 0 ? programs.length : ""} dữ liệu...
        </div>
      ) : error ? (
        <div className="text-center py-12 text-destructive text-sm">{error}</div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{results.length} kết quả phù hợp</span>
            <Badge variant="secondary" className="text-xs">{results.filter(r => r.passed).length} khả năng đạt</Badge>
          </div>
          <div className="space-y-2">
            {results.map((row, idx) => (
              <div key={`${row.program.id}-${row.program.year}-${row.program.admission_block}-${idx}`}
                className={cn("rounded-lg border p-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between transition-colors",
                  row.passed ? "border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/30" : "bg-card hover:bg-muted/10")}>
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded border bg-muted text-muted-foreground">{row.program.year}</span>
                  <p className="font-semibold text-sm text-foreground mt-1">{row.program.school_name}</p>
                  <p className="text-xs text-muted-foreground">{row.program.major_name}</p>
                </div>
                <div className="flex flex-col items-start sm:items-end gap-1">
                  <ScoreBadge score={row.program.benchmark_score} block={row.program.admission_block} userScore={userScore} />
                  {userScore !== undefined && (
                    <div className="text-[10px] text-muted-foreground">
                      Điểm: <span className="font-bold">{userScore}</span>
                      {row.passed
                        ? <span className="text-green-600 ml-1">✓</span>
                        : <span className="text-amber-600 ml-1">(-{(row.program.benchmark_score - userScore).toFixed(1)})</span>}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {results.length === 0 && (
              <div className="text-center py-12 text-muted-foreground text-sm border border-dashed rounded-xl">
                Không tìm thấy ngành phù hợp. Hãy thử thay đổi bộ lọc.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
