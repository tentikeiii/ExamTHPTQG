import Link from 'next/link'
import { Plus, BookOpen, FileText, Video, StickyNote, ArrowLeft, ExternalLink } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DeleteMaterialButton } from '@/components/delete-material-button'
import { requireAdmin } from '@/lib/auth'

const subjectLabels: Record<string, string> = {
  math: 'Toán',
  physics: 'Vật lý',
  chemistry: 'Hóa học',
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

export default async function AdminMaterialsPage() {
  const { supabase } = await requireAdmin()

  const { data: materials } = await supabase
    .from('materials')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/admin">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <BookOpen className="h-6 w-6" />
              Quản lý nội dung học
            </h1>
            <p className="text-muted-foreground">{materials?.length || 0} tài liệu trong hệ thống</p>
          </div>
        </div>
        <Button asChild>
          <Link href="/admin/materials/new">
            <Plus className="h-4 w-4 mr-2" />
            Thêm tài liệu
          </Link>
        </Button>
      </div>

      {materials && materials.length > 0 ? (
        <div className="grid gap-4">
          {materials.map((material) => {
            const TypeIcon = typeIcons[material.type] || FileText
            return (
              <Card key={material.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-muted">
                        <TypeIcon className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{material.title}</CardTitle>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <Badge variant="outline">{subjectLabels[material.subject]}</Badge>
                          <Badge variant="secondary">{material.topic}</Badge>
                          <Badge>{typeLabels[material.type]}</Badge>
                          <Badge variant="outline">{categoryLabels[material.category || 'theory']}</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" asChild>
                        <a href={material.url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4 mr-1" />
                          Mở
                        </a>
                      </Button>
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/admin/materials/${material.id}`}>Sửa</Link>
                      </Button>
                      <DeleteMaterialButton id={material.id} title={material.title} />
                    </div>
                  </div>
                </CardHeader>
                {material.description && (
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{material.description}</p>
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Chưa có tài liệu nào</h3>
            <p className="text-muted-foreground mb-4">Bắt đầu bằng cách thêm tài liệu học tập mới</p>
            <Button asChild>
              <Link href="/admin/materials/new">
                <Plus className="h-4 w-4 mr-2" />
                Thêm tài liệu đầu tiên
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
