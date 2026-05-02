'use client'

import { ShieldCheck } from 'lucide-react'

interface AdminDashboardHeaderProps {
  adminEmail: string
}

export function AdminDashboardHeader({ adminEmail }: AdminDashboardHeaderProps) {
  return (
    <div className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-600 to-blue-500 p-6 text-white">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Trang Quản trị</h1>
          <p className="mt-1 text-sm text-blue-100">
            Bảng điều khiển dành cho giáo viên quản lý học viên, học liệu và AI cá nhân hóa.
          </p>
          <p className="mt-3 text-xs text-blue-100">Đăng nhập: {adminEmail}</p>
        </div>
        <div className="rounded-xl bg-white/15 p-3">
          <ShieldCheck className="h-6 w-6" />
        </div>
      </div>
    </div>
  )
}
