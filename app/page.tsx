import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  GraduationCap,
  FileText,
  Target,
  Clock,
  BookOpen,
  TrendingUp,
  ArrowRight,
  Sparkles,
} from 'lucide-react'

const features = [
  {
    icon: FileText,
    title: 'Ngân hàng đề thi',
    description: 'Đề luyện theo chuẩn THPTQG cho Toán, Lý, Hóa',
  },
  {
    icon: Clock,
    title: 'Làm bài theo thời gian',
    description: 'Mô phỏng thời gian thi thật và theo dõi tiến độ',
  },
  {
    icon: TrendingUp,
    title: 'Phân tích kết quả',
    description: 'Theo dõi điểm yếu theo chủ đề và câu sai phổ biến',
  },
  {
    icon: Target,
    title: 'Luyện tập theo chuyên đề',
    description: 'Học theo từng topic và từng mức độ khó',
  },
  {
    icon: BookOpen,
    title: 'Kho nội dung học tập',
    description: 'Lý thuyết, công thức, bài tập mẫu và luyện thi',
  },
  {
    icon: Sparkles,
    title: 'Gợi ý ngành theo điểm',
    description: 'Tìm ngành, trường phù hợp theo điểm dự kiến',
  },
]

const subjects = [
  { name: 'Toán học', color: 'bg-blue-500', questions: '500+' },
  { name: 'Vật lý', color: 'bg-green-500', questions: '400+' },
  { name: 'Hóa học', color: 'bg-orange-500', questions: '400+' },
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-card/80 backdrop-blur-sm">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="rounded-lg bg-primary/10 p-2">
              <GraduationCap className="h-6 w-6 text-primary" />
            </div>
            <span className="text-xl font-bold">THPTQG LMS</span>
          </Link>
          <Button asChild>
            <Link href="/auth/login">Đăng nhập</Link>
          </Button>
        </div>
      </header>

      <section className="py-18 lg:py-24">
        <div className="container mx-auto px-4 text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
            <GraduationCap className="h-4 w-4" />
            Nền tảng học tập và luyện thi THPTQG
          </div>
          <h1 className="mb-5 text-4xl font-bold tracking-tight md:text-5xl">
            Hệ thống học tập Toán - Lý - Hóa
            <span className="text-primary"> dành cho mục tiêu đại học</span>
          </h1>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-muted-foreground">
            Tài khoản học viên được cấp bởi quản trị viên. Học tập, luyện đề, phân tích kết quả và gợi ý ngành phù hợp theo điểm dự kiến.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" className="px-8 text-lg" asChild>
              <Link href="/auth/login">
                Vào hệ thống
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="bg-muted/50 py-14">
        <div className="container mx-auto px-4">
          <h2 className="mb-10 text-center text-3xl font-bold">Các môn học</h2>
          <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-3">
            {subjects.map((subject) => (
              <Card key={subject.name} className="text-center">
                <CardHeader>
                  <div className={`mx-auto mb-4 h-14 w-14 rounded-full ${subject.color}`} />
                  <CardTitle>{subject.name}</CardTitle>
                  <CardDescription>{subject.questions} câu hỏi</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="container mx-auto px-4">
          <h2 className="mb-4 text-center text-3xl font-bold">Năng lực hệ thống</h2>
          <p className="mx-auto mb-10 max-w-2xl text-center text-muted-foreground">
            Đủ chức năng cho một nền tảng LMS + luyện thi + gợi ý ngành trong cùng một luồng học tập.
          </p>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title}>
                <CardHeader>
                  <div className="mb-2 w-fit rounded-lg bg-primary/10 p-3">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                  <CardDescription>{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
