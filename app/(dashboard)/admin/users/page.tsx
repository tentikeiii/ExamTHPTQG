import Link from 'next/link'
import { ArrowLeft, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { requireAdmin } from '@/lib/auth'
import { AdminUserManagement } from '@/components/admin-user-management'

export default async function AdminUsersPage() {
  const { supabase } = await requireAdmin()
  const { data: users } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/admin">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Users className="h-6 w-6" />
            Quản lý người dùng
          </h1>
          <p className="text-muted-foreground">
            Tạo tài khoản, phân quyền, khóa/mở và quản lý premium.
          </p>
        </div>
      </div>

      <AdminUserManagement users={users || []} />
    </div>
  )
}
