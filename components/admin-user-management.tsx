'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import type { Profile } from '@/lib/types'

interface AdminUserManagementProps {
  users: Profile[]
}

export function AdminUserManagement({ users }: AdminUserManagementProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [form, setForm] = useState({
    email: '',
    password: '',
    full_name: '',
    role: 'student',
    is_premium: false,
  })
  const filteredUsers = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return users
    return users.filter((user) => {
      const name = user.full_name?.toLowerCase() || ''
      const email = user.email?.toLowerCase() || ''
      return name.includes(normalized) || email.includes(normalized)
    })
  }, [users, query])

  async function createUser(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(payload.error || 'Không thể tạo tài khoản')
        return
      }

      setForm({ email: '', password: '', full_name: '', role: 'student', is_premium: false })
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  async function updateUser(
    id: string,
    patch: { account_status?: 'active' | 'locked'; role?: 'admin' | 'student'; is_premium?: boolean },
  ) {
    setError(null)
    const response = await fetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}))
      setError(payload.error || 'Cập nhật thất bại')
      return
    }
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Tạo tài khoản học viên</CardTitle>
          <CardDescription>Tài khoản được tạo trực tiếp bởi admin, không có tự đăng ký công khai.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={createUser} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="full_name">Họ tên</Label>
              <Input
                id="full_name"
                value={form.full_name}
                onChange={(e) => setForm((prev) => ({ ...prev, full_name: e.target.value }))}
                placeholder="Nguyễn Văn A"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="text"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="hocvien hoặc hocvien@example.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Mật khẩu tạm</Label>
              <Input
                id="password"
                type="password"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Vai trò</Label>
              <Select
                value={form.role}
                onValueChange={(value) => setForm((prev) => ({ ...prev, role: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">User thường</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2 flex items-center justify-between rounded-lg border p-3">
              <p className="text-sm font-medium">Kích hoạt gói premium</p>
              <Switch
                checked={form.is_premium}
                onCheckedChange={(value) => setForm((prev) => ({ ...prev, is_premium: value }))}
              />
            </div>
            {error && <p className="md:col-span-2 text-sm text-destructive">{error}</p>}
            <div className="md:col-span-2 flex justify-end">
              <Button type="submit" disabled={loading}>
                {loading ? 'Đang tạo...' : 'Tạo tài khoản'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách người dùng</CardTitle>
          <CardDescription>Quản lý quyền, khóa/mở tài khoản và premium.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="user-search">Tìm nhanh theo tên hoặc email</Label>
            <Input
              id="user-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập tên/email người dùng..."
            />
          </div>
          {filteredUsers.map((user) => (
            <div key={user.id} className="flex flex-col gap-3 rounded-lg border p-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-medium">{user.full_name || user.email}</p>
                <p className="text-sm text-muted-foreground">{user.email}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    updateUser(user.id, {
                      role: user.role === 'admin' ? 'student' : 'admin',
                      account_status: user.account_status || 'active',
                      is_premium: !!user.is_premium,
                    })
                  }
                >
                  {user.role === 'admin' ? 'Hạ quyền user' : 'Nâng quyền admin'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    updateUser(user.id, {
                      role: user.role,
                      account_status: user.account_status === 'locked' ? 'active' : 'locked',
                      is_premium: !!user.is_premium,
                    })
                  }
                >
                  {user.account_status === 'locked' ? 'Mở khóa' : 'Khóa tài khoản'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    updateUser(user.id, {
                      role: user.role,
                      account_status: user.account_status || 'active',
                      is_premium: !user.is_premium,
                    })
                  }
                >
                  {user.is_premium ? 'Tắt premium' : 'Bật premium'}
                </Button>
              </div>
            </div>
          ))}
          {filteredUsers.length === 0 && <p className="text-sm text-muted-foreground">Không có người dùng phù hợp.</p>}
        </CardContent>
      </Card>
    </div>
  )
}
