import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { GraduationCap, BookOpen, Shuffle, Target, FolderOpen } from 'lucide-react'

const subjects = [
  {
    key: 'math',
    label: 'Toán học',
    description: 'Luyện tập các dạng bài toán',
    color: 'bg-blue-500',
    lightColor: 'bg-blue-500/10',
    textColor: 'text-blue-600',
  },
  {
    key: 'physics',
    label: 'Vật lý',
    description: 'Ôn tập công thức và bài tập',
    color: 'bg-green-500',
    lightColor: 'bg-green-500/10',
    textColor: 'text-green-600',
  },
  {
    key: 'chemistry',
    label: 'Hóa học',
    description: 'Nắm vững phản ứng và tính toán',
    color: 'bg-orange-500',
    lightColor: 'bg-orange-500/10',
    textColor: 'text-orange-600',
  },
]

const folderLinks = [
  { key: 'theory', label: 'Ôn tập lý thuyết' },
  { key: 'exam_practice', label: 'Luyện thi' },
  { key: 'formula', label: 'Công thức cần nhớ' },
  { key: 'sample_exercise', label: 'Bài tập mẫu' },
]

export default async function PracticePage() {
  const supabase = await createClient()

  const { count: mathCount } = await supabase
    .from('questions')
    .select('*', { count: 'exact', head: true })
    .eq('subject', 'math')
  const { count: physicsCount } = await supabase
    .from('questions')
    .select('*', { count: 'exact', head: true })
    .eq('subject', 'physics')
  const { count: chemistryCount } = await supabase
    .from('questions')
    .select('*', { count: 'exact', head: true })
    .eq('subject', 'chemistry')

  const counts: Record<string, number> = {
    math: mathCount || 0,
    physics: physicsCount || 0,
    chemistry: chemistryCount || 0,
  }

  const { data: topics } = await supabase.from('questions').select('subject, topic')
  const topicsMap: Record<string, Set<string>> = {
    math: new Set(),
    physics: new Set(),
    chemistry: new Set(),
  }
  topics?.forEach((t) => {
    if (topicsMap[t.subject]) {
      topicsMap[t.subject].add(t.topic)
    }
  })

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <GraduationCap className="h-8 w-8" />
          Luyện tập theo môn
        </h1>
        <p className="text-muted-foreground mt-1">
          Học theo cấu trúc LMS: lý thuyết, luyện thi, công thức và bài tập mẫu.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {subjects.map((subject) => (
          <Card key={subject.key} className="overflow-hidden">
            <div className={`h-2 ${subject.color}`} />
            <CardHeader>
              <div className={`p-3 w-fit rounded-lg ${subject.lightColor}`}>
                <BookOpen className={`h-6 w-6 ${subject.textColor}`} />
              </div>
              <CardTitle className="mt-4">{subject.label}</CardTitle>
              <CardDescription>{subject.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Số câu hỏi</span>
                <span className="font-medium">{counts[subject.key] || 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Chủ đề</span>
                <span className="font-medium">{topicsMap[subject.key]?.size || 0}</span>
              </div>

              <div className="grid gap-2">
                {folderLinks.map((folder) => (
                  <Button key={folder.key} variant="outline" size="sm" asChild className="justify-start">
                    <Link href={`/materials?subject=${subject.key}`}>
                      <FolderOpen className="h-4 w-4 mr-2" />
                      {folder.label}
                    </Link>
                  </Button>
                ))}
              </div>

              <div className="flex gap-2">
                <Button asChild className="flex-1">
                  <Link href={`/practice/${subject.key}`}>
                    <Target className="h-4 w-4 mr-2" />
                    Chọn chủ đề
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href={`/practice/${subject.key}/random`}>
                    <Shuffle className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
