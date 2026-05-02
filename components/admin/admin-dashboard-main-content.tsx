'use client'

import Link from 'next/link'
import { Users, LibraryBig, BrainCircuit, ArrowRight } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface AdminDashboardMainContentProps {
  usersCount: number
  testsCount: number
  questionsCount: number
  materialsCount: number
}

const sections = [
  {
    title: 'Quản lý học viên',
    description: 'Admin cấp tài khoản, import Excel danh sách lớp và reset mật khẩu nhanh cho học viên.',
    href: '/admin/users',
    cta: 'Mở quản lý học viên',
    icon: Users,
  },
  {
    title: 'Kho học liệu',
    description: 'Tạo đề thi, quản trị ngân hàng câu hỏi và upload tài liệu PDF phục vụ ôn luyện.',
    href: '/admin/tests',
    cta: 'Mở kho học liệu',
    icon: LibraryBig,
  },
  {
    title: 'Giám sát AI & Cá nhân hóa',
    description: 'Theo dõi điểm yếu, thời gian làm bài và xây dựng đề riêng theo năng lực từng học viên.',
    href: '/admin/performance',
    cta: 'Mở giám sát học tập',
    icon: BrainCircuit,
  },
]

export function AdminDashboardMainContent({
  usersCount,
  testsCount,
  questionsCount,
  materialsCount,
}: AdminDashboardMainContentProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-blue-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Học viên</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-700">{usersCount}</p>
          </CardContent>
        </Card>
        <Card className="border-blue-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Đề thi</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-700">{testsCount}</p>
          </CardContent>
        </Card>
        <Card className="border-blue-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Câu hỏi</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-700">{questionsCount}</p>
          </CardContent>
        </Card>
        <Card className="border-blue-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Tài liệu</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-700">{materialsCount}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <Card key={section.title} className="border-blue-100">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-700">
                <section.icon className="h-5 w-5" />
                {section.title}
              </CardTitle>
              <CardDescription>{section.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="bg-blue-600 hover:bg-blue-700">
                <Link href={section.href}>
                  {section.cta}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
