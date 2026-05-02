from pathlib import Path
path = Path(r'c:\Users\Vantan\Downloads\b_b29EM8a0ci7\app\(dashboard)\university\page.tsx')
path.write_text(r'''"use client"

import { useState, useMemo, useRef, useEffect } from "react"
import { Search, ChevronDown, X, GraduationCap, BookOpen, Brain, Filter, SortAsc } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"

// ─── Types ───────────────────────────────────────────────────────────────────

type AdmissionBlock = "A00" | "A01" | "D01"

interface ProgramRow {
  id: string
  year: number
  school_name: string
  major_name: string
  admission_block: AdmissionBlock
  benchmark_score: number
  city?: string | null
}

interface MajorComboboxProps {
  options: string[]
  value: string
  onChange: (val: string) => void
}

interface ResultRow {
  program: ProgramRow
  passed: boolean
  userScore?: number
}

// ─── Constants ────────────────────────────────────────────────────────────────

const BLOCK_META: Record<AdmissionBlock, { label: string; icon: React.ReactNode; color: string; bgColor: string; borderColor: string; description: string }> = {
  A00: {
    label: "A00",
    icon: <GraduationCap className="w-3.5 h-3.5" />,
    color: "text-blue-700 dark:text-blue-300",
    bgColor: "bg-blue-50 dark:bg-blue-950",
    borderColor: "border-blue-200 dark:border-blue-800",
    description: "Tổ hợp A00: Toán, Lý, Hóa",
  },
  A01: {
    label: "A01",
    icon: <BookOpen className="w-3.5 h-3.5" />,
    color: "text-green-700 dark:text-green-300",
    bgColor: "bg-green-50 dark:bg-green-950",
    borderColor: "border-green-200 dark:border-green-800",
    description: "Tổ hợp A01: Toán, Lý, Anh",
  },
  D01: {
    label: "D01",
    icon: <Brain className="w-3.5 h-3.5" />,
    color: "text-purple-700 dark:text-purple-300",
    bgColor: "bg-purple-50 dark:bg-purple-950",
    borderColor: "border-purple-200 dark:border-purple-800",
    description: "Tổ hợp D01: Toán, Văn, Anh",
  },
}

const BLOCKS: AdmissionBlock[] = ["A00", "A01", "D01"]

// ─── Components ───────────────────────────────────────────────────────────────

function MajorCombobox({ options, value, onChange }: MajorComboboxProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const ref = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(
    () =>
      options
        .filter((major) => major.toLowerCase().includes(search.toLowerCase()))
        .slice(0, 200),
    [options, search]
  )

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
        setSearch("")
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50)
  }, [open])

  return (
    <div ref={ref} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md border text-sm text-left",
          "bg-background hover:bg-muted/50 transition-colors",
          open ? "border-primary ring-1 ring-primary/20" : "border-input"
        )}
      >
        <span className={value ? "text-foreground" : "text-muted-foreground"}>
          {value || "Chọn ngành học..."}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {value && (
            <span
              role="button"
              onClick={(e) => {
                e.stopPropagation()
                onChange("")
              }}
              className="text-muted-foreground hover:text-foreground p-0.5 rounded"
            >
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
            <input
              ref={inputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm ngành theo tên..."
              className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground"
            />
            {search && (
              <button onClick={() => setSearch("")} className="text-muted-foreground hover:text-foreground">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">Không tìm thấy ngành phù hợp</div>
            ) : (
              filtered.map((major) => (
                <button
                  key={major}
                  type="button"
                  onClick={() => {
                    onChange(major)
                    setOpen(false)
                    setSearch("")
                  }}
                  className={cn(
                    "w-full text-left px-3 py-2.5 flex items-center gap-3 hover:bg-muted/60 transition-colors text-sm",
                    value === major && "bg-primary/5"
                  )}
                >
                  <span className={value === major ? "text-primary font-medium" : "text-foreground"}>{major}</span>
                  {value === major && <span className="ml-auto text-primary shrink-0">✓</span>}
                </button>
              ))}
            )}
          </div>

          <div className="px-3 py-1.5 border-t border-border bg-muted/30 text-xs text-muted-foreground">{filtered.length} ngành</div>
        </div>
      )}
    </div>
  )
}

function ScoreBadge({ score, block, userScore }: { score: number; block: AdmissionBlock; userScore?: number }) {
  const meta = BLOCK_META[block]
  const passed = userScore !== undefined && userScore >= score
  const close = userScore !== undefined && !passed && userScore >= score - 1.5

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs font-medium",
        meta.bgColor,
        meta.borderColor,
        meta.color
      )}
    >
      {meta.icon}
      <span className="font-mono font-semibold">{score.toFixed(2)}</span>
      <span className="opacity-70">|</span>
      <span className="truncate max-w-[120px]">{meta.label}</span>
      {passed && <span className="ml-0.5 text-green-600 dark:text-green-400 font-bold">✓</span>}
      {close && <span className="ml-0.5 text-amber-600 dark:text-amber-400" title="Gần đạt">~</span>}
    </div>
  )
}

export default function UniversityScoreSearch() {
  const [programs, setPrograms] = useState<ProgramRow[]>([])
  const [majors, setMajors] = useState<string[]>([])
  const [cities, setCities] = useState<string[]>([])
  const [years, setYears] = useState<number[]>([])
  const [selectedMajor, setSelectedMajor] = useState("")
  const [selectedCity, setSelectedCity] = useState<"all" | string>("all")
  const [selectedBlock, setSelectedBlock] = useState<"all" | AdmissionBlock>("all")
  const [selectedYear, setSelectedYear] = useState<"all" | number>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [score, setScore] = useState("")
  const [sortBy, setSortBy] = useState<"score_asc" | "score_desc" | "school">("score_asc")
  const [hasSearched, setHasSearched] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadPrograms() {
      setLoading(true)
      const supabase = createClient()
      const { data, error } = await supabase
        .from("university_programs")
        .select("id, year, school_name, major_name, admission_block, benchmark_score, city")
        .order("benchmark_score", { ascending: true })
        .limit(2000)

      if (error) {
        setError(error.message)
        setPrograms([])
      } else if (data) {
        const normalized = data
          .filter((item): item is ProgramRow => item.admission_block === "A00" || item.admission_block === "A01" || item.admission_block === "D01")
          .map((item) => ({
            ...item,
            benchmark_score: typeof item.benchmark_score === "string" ? Number(item.benchmark_score) : item.benchmark_score,
          }))
        setPrograms(normalized)
        setMajors(Array.from(new Set(normalized.map((item) => item.major_name))).sort())
        setCities(Array.from(new Set(normalized.map((item) => item.city || "Khác"))).sort())
        setYears(Array.from(new Set(normalized.map((item) => item.year))).sort((a, b) => b - a))
      }
      setLoading(false)
    }

    loadPrograms().catch((err) => {
      setError((err as Error).message)
      setLoading(false)
    })
  }, [])

  const userScore = useMemo(() => {
    const parsed = parseFloat(score)
    return Number.isFinite(parsed) ? parsed : undefined
  }, [score])

  const results = useMemo(() => {
    if (!hasSearched) return []

    return programs
      .filter((program) => {
        if (selectedCity !== "all" && program.city !== selectedCity) return false
        if (selectedBlock !== "all" && program.admission_block !== selectedBlock) return false
        if (selectedMajor && program.major_name !== selectedMajor) return false
        if (selectedYear !== "all" && program.year !== selectedYear) return false
        if (searchQuery) {
          const query = searchQuery.toLowerCase()
          return (
            program.school_name.toLowerCase().includes(query) ||
            program.major_name.toLowerCase().includes(query) ||
            (program.city || "").toLowerCase().includes(query)
          )
        }
        return true
      })
      .filter((program) => {
        if (userScore === undefined) return true
        return program.benchmark_score <= userScore + 3
      })
      .map((program) => ({
        program,
        userScore,
        passed: userScore !== undefined ? userScore >= program.benchmark_score : false,
      }))
      .sort((a, b) => {
        if (sortBy === "score_asc") return a.program.benchmark_score - b.program.benchmark_score
        if (sortBy === "score_desc") return b.program.benchmark_score - a.program.benchmark_score
        return a.program.school_name.localeCompare(b.program.school_name)
      })
  }, [hasSearched, programs, selectedCity, selectedBlock, selectedMajor, selectedYear, searchQuery, userScore, sortBy])

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <GraduationCap className="w-5 h-5 text-primary" />
              <h2 className="font-semibold text-foreground">Tìm ngành và trường phù hợp</h2>
            </div>
            <p className="text-sm text-muted-foreground">Dữ liệu ngành và trường đã được crawl vào Supabase. Chọn ngành, tổ hợp và điểm dự kiến để lọc kết quả.</p>
          </div>
          <div className="text-sm text-muted-foreground">
            {loading ? "Đang tải dữ liệu..." : error ? f"Lỗi: {error}" : f"{programs.length} chương trình có sẵn"}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Nhập điểm dự kiến</label>
            <Input
              type="number"
              min={0}
              max={30}
              step={0.01}
              placeholder="Ví dụ 26.5"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="h-9 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Tổ hợp xét tuyển</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSelectedBlock("all")}
                className={cn(
                  "rounded-md border px-3 py-2 text-xs font-medium transition",
                  selectedBlock === "all"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-input bg-background text-foreground hover:border-primary"
                )}
              >
                Tất cả
              </button>
              {BLOCKS.map((block) => (
                <button
                  key={block}
                  type="button"
                  onClick={() => setSelectedBlock(block)}
                  className={cn(
                    "rounded-md border px-3 py-2 text-xs font-medium transition",
                    selectedBlock === block
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-input bg-background text-foreground hover:border-primary"
                  )}
                >
                  {block}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-3 border-t border-border">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Ngành học</label>
            <MajorCombobox options={majors} value={selectedMajor} onChange={setSelectedMajor} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Thành phố</label>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="all">Tất cả</option>
              {cities.map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Năm</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value === "all" ? "all" : Number(e.target.value))}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="all">Tất cả</option>
              {years.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-border">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Tìm kiếm trường / ngành</label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-muted-foreground" />
              <Input
                className="pl-8 h-9 text-sm"
                placeholder="Tên trường, ngành, thành phố..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground font-medium">Sắp xếp</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="score_asc">Điểm thấp → cao</option>
              <option value="score_desc">Điểm cao → thấp</option>
              <option value="school">Trường A-Z</option>
            </select>
          </div>
        </div>

        <Button
          className="w-full"
          onClick={() => setHasSearched(true)}
          disabled={loading || !!error || programs.length === 0}
        >
          <Search className="w-4 h-4 mr-2" />
          Tìm chương trình phù hợp
        </Button>
      </div>

      {hasSearched && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground">{results.length} kết quả</span>
              {userScore !== undefined && (
                <Badge variant="secondary" className="text-xs">
                  {results.filter((r) => r.passed).length} khả năng đạt
                </Badge>
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              {selectedBlock !== "all" ? `Tổ hợp ${selectedBlock}` : "Tất cả tổ hợp"}
            </div>
          </div>

          {results.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm border border-dashed rounded-xl">
              Không tìm thấy kết quả phù hợp.
              <br />
              Thử điều chỉnh điểm, bộ lọc hoặc chọn rộng hơn.
            </div>
          ) : (
            <div className="space-y-2">
              {results.map((row, idx) => (
                <div
                  key={`${row.program.id}-${row.program.admission_block}-${idx}`}
                  className={cn(
                    "rounded-lg border p-4 flex flex-col gap-3 sm:flex-row sm:items-center transition-colors",
                    row.passed
                      ? "border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/30"
                      : "border-border bg-card hover:bg-muted/30"
                  )}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="text-[10px] font-mono px-2 py-1 rounded border bg-muted text-muted-foreground">{row.program.year}</span>
                      <span className="text-[10px] font-mono px-2 py-1 rounded border bg-muted text-muted-foreground">{row.program.city || "Chưa rõ"}</span>
                    </div>
                    <p className="font-semibold text-sm text-foreground">{row.program.school_name}</p>
                    <p className="text-sm text-muted-foreground">{row.program.major_name}</p>
                  </div>
                  <div className="flex flex-col items-start sm:items-end gap-2">
                    <ScoreBadge score={row.program.benchmark_score} block={row.program.admission_block} userScore={row.userScore} />
                    {row.userScore !== undefined ? (
                      <div className="text-[11px] text-muted-foreground">
                        Điểm của bạn: <span className={cn("font-semibold", row.passed ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400")}>{row.userScore}</span>
                        {row.passed ? (
                          <span className="ml-1 text-green-600 dark:text-green-400">✓ Đạt</span>
                        ) : (
                          <span className="ml-1 text-amber-600 dark:text-amber-400">(thiếu {(row.program.benchmark_score - row.userScore).toFixed(2)})</span>
                        )}
                      </div>
                    ) : (
                      <div className="text-[11px] text-muted-foreground">Nhập điểm để biết khả năng đạt.</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
''' , encoding='utf-8')
print('wrote file', path)
