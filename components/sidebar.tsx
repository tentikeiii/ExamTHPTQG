'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import type { Profile } from '@/lib/types'
import type { User } from '@supabase/supabase-js'
import {
  LayoutDashboard,
  FileText,
  History,
  BookOpen,
  ShieldCheck,
  LogOut,
  GraduationCap,
  Menu,
  X,
  ChevronRight,
  Users,
  LibraryBig,
  BrainCircuit,
  PlusSquare,
  HelpCircle,
  FileUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useState } from 'react'

interface SidebarProps {
  user: User
  profile: Profile | null
}

const studentLinks = [
  { href: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { href: '/tests', label: 'Đề thi', icon: FileText },
  { href: '/practice', label: 'Luyện tập', icon: GraduationCap },
  { href: '/history', label: 'Lịch sử', icon: History },
  { href: '/materials', label: 'Tài liệu', icon: BookOpen },
]

const adminLinks = [
  {
    href: '/admin/users',
    label: 'Quản lý học viên',
    description: 'Cấp tài khoản, import Excel, reset mật khẩu',
    icon: Users,
  },
  {
    href: '/admin/materials',
    label: 'Kho học liệu',
    description: 'Tạo đề, ngân hàng câu hỏi, tài liệu PDF',
    icon: LibraryBig,
    children: [
      { href: '/admin/tests/new', label: 'Tạo đề thi', icon: PlusSquare },
      { href: '/admin/questions', label: 'Ngân hàng câu hỏi', icon: HelpCircle },
      { href: '/admin/materials', label: 'Tài liệu PDF', icon: FileUp },
    ],
  },
  {
    href: '/admin/performance',
    label: 'Giám sát AI & Cá nhân hóa',
    description: 'Phân tích điểm yếu, thời gian làm bài, đề riêng',
    icon: BrainCircuit,
  },
]

export function Sidebar({ user, profile }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [mobileOpen, setMobileOpen] = useState(false)

  const isAdmin = profile?.role === 'admin'
  const links = isAdmin ? adminLinks : studentLinks

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/auth/login')
    router.refresh()
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 lg:hidden"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {mobileOpen && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-card border-r transform transition-transform duration-200 ease-in-out lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex flex-col h-full">
          <div className="p-6 border-b">
            <Link href={isAdmin ? '/admin' : '/dashboard'} className="flex items-center gap-3">
              <div className={cn('p-2 rounded-lg', isAdmin ? 'bg-blue-100' : 'bg-primary/10')}>
                {isAdmin ? (
                  <ShieldCheck className="h-6 w-6 text-blue-700" />
                ) : (
                  <GraduationCap className="h-6 w-6 text-primary" />
                )}
              </div>
              <div>
                <h1 className="font-bold text-lg">THPTQG</h1>
                <p className="text-xs text-muted-foreground">
                  {isAdmin ? 'Bảng điều khiển quản trị' : 'Luyện thi trực tuyến'}
                </p>
              </div>
            </Link>
          </div>

          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {isAdmin && (
              <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-blue-700">
                Menu quản trị
              </p>
            )}
            {links.map((link) => {
              const hasChildren = 'children' in link && Array.isArray(link.children)
              const isActive =
                pathname === link.href ||
                pathname.startsWith(link.href) ||
                (hasChildren ? link.children.some((child) => pathname === child.href || pathname.startsWith(child.href)) : false)
              return (
                <div key={link.href} className="space-y-1">
                  <Link
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                      isActive
                        ? isAdmin
                          ? 'bg-blue-600 text-white'
                          : 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <link.icon className="h-5 w-5" />
                    <div className="min-w-0">
                      <p className="truncate">{link.label}</p>
                      {'description' in link && isAdmin ? (
                        <p
                          className={cn(
                            'text-[11px] leading-tight truncate',
                            isActive ? 'text-blue-100' : 'text-muted-foreground',
                          )}
                        >
                          {link.description}
                        </p>
                      ) : null}
                    </div>
                    {isActive && <ChevronRight className="h-4 w-4 ml-auto" />}
                  </Link>

                  {hasChildren && (
                    <div className="ml-4 space-y-1 border-l border-blue-100 pl-2">
                      {link.children.map((child) => {
                        const childActive = pathname === child.href || pathname.startsWith(child.href)
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setMobileOpen(false)}
                            className={cn(
                              'flex items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors',
                              childActive
                                ? 'bg-blue-50 text-blue-700'
                                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                            )}
                          >
                            <child.icon className="h-3.5 w-3.5" />
                            {child.label}
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </nav>

          <div className="p-4 border-t">
            <div className="flex items-center gap-3 px-3 py-2 mb-2">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-sm font-medium text-primary">
                  {user.email?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user.email}</p>
                <p className="text-xs text-muted-foreground capitalize">
                  {profile?.role === 'admin' ? 'Quản trị viên' : 'Học sinh'}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              className="w-full justify-start text-muted-foreground hover:text-foreground"
              onClick={handleLogout}
            >
              <LogOut className="h-5 w-5 mr-3" />
              Đăng xuất
            </Button>
          </div>
        </div>
      </aside>
    </>
  )
}
