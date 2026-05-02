import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { BookOpen, FileText, Video, StickyNote, ExternalLink, FolderOpen } from 'lucide-react'
import { TestFilters } from '@/components/test-filters'
import { Empty } from '@/components/ui/empty'
import type { Material } from '@/lib/types'

interface MaterialsPageProps {
  searchParams: Promise<{ subject?: string }>
}

const subjectColors: Record<string, { bg: string; text: string }> = {
  math: { bg: 'bg-blue-500/10', text: 'text-blue-600' },
  physics: { bg: 'bg-green-500/10', text: 'text-green-600' },
  chemistry: { bg: 'bg-orange-500/10', text: 'text-orange-600' },
}

const typeIcons: Record<string, typeof FileText> = {
  pdf: FileText,
  video: Video,
  note: StickyNote,
}

const typeLabels: Record<string, string> = {
  pdf: 'PDF',
  video: 'Video',
  note: 'Ghi chú',
}

const categoryLabels: Record<string, string> = {
  theory: 'Ôn tập lý thuyết',
  exam_practice: 'Luyện thi',
  formula: 'Công thức cần nhớ',
  sample_exercise: 'Bài tập mẫu',
}

export default async function MaterialsPage({ searchParams }: MaterialsPageProps) {
  const params = await searchParams
  const supabase = await createClient()

  let query = supabase.from('materials').select('*').order('created_at', { ascending: false })
  if (params.subject && params.subject !== 'all') {
    query = query.eq('subject', params.subject)
  }

  const { data: materials } = await query
  const materialsByCategory: Record<string, Material[]> = {}

  for (const material of materials || []) {
    const key = material.category || 'theory'
    if (!materialsByCategory[key]) {
      materialsByCategory[key] = []
    }
    materialsByCategory[key].push(material)
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <BookOpen className="h-8 w-8" />
          Tài liệu học tập
        </h1>
        <p className="text-muted-foreground mt-1">
          Nội dung theo cấu trúc thư mục LMS: lý thuyết, luyện thi, công thức, bài tập mẫu.
        </p>
      </div>

      <TestFilters currentSubject={params.subject || 'all'} basePath="/materials" />

      {Object.keys(materialsByCategory).length > 0 ? (
        <div className="space-y-8">
          {Object.entries(materialsByCategory).map(([category, categoryMaterials]) => (
            <div key={category} className="space-y-4">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <FolderOpen className="h-5 w-5" />
                {categoryLabels[category] || category}
              </h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {categoryMaterials.map((material) => {
                  const colors = subjectColors[material.subject]
                  const Icon = typeIcons[material.type]

                  return (
                    <Card key={material.id} className="hover:shadow-md transition-shadow">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className={`p-2 rounded-lg ${colors.bg}`}>
                            <Icon className={`h-5 w-5 ${colors.text}`} />
                          </div>
                          <span className={`text-xs px-2 py-1 rounded-full ${colors.bg} ${colors.text}`}>
                            {typeLabels[material.type]}
                          </span>
                        </div>
                        <CardTitle className="mt-2 text-lg">{material.title}</CardTitle>
                        {material.description && <CardDescription>{material.description}</CardDescription>}
                      </CardHeader>
                      <CardContent>
                        <Button className="w-full" asChild>
                          <a href={material.url} target="_blank" rel="noopener noreferrer">
                            Xem tài liệu
                            <ExternalLink className="h-4 w-4 ml-2" />
                          </a>
                        </Button>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card className="p-12">
          <Empty
            icon={<BookOpen />}
            title="Chưa có tài liệu"
            description={
              params.subject && params.subject !== 'all'
                ? 'Chưa có tài liệu cho môn học này'
                : 'Chưa có tài liệu nào trong hệ thống'
            }
          />
        </Card>
      )}
    </div>
  )
}
