import { requireAdmin } from '@/lib/auth'
import { AdminDashboardHeader } from '@/components/admin/admin-dashboard-header'
import { AdminDashboardMainContent } from '@/components/admin/admin-dashboard-main-content'

export default async function AdminPage() {
  const { supabase, user } = await requireAdmin()

  const [{ count: questionsCount }, { count: testsCount }, { count: materialsCount }, { count: usersCount }] = await Promise.all([
    supabase.from('questions').select('*', { count: 'exact', head: true }),
    supabase.from('tests').select('*', { count: 'exact', head: true }),
    supabase.from('materials').select('*', { count: 'exact', head: true }),
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
  ])

  return (
    <div className="space-y-8">
      <AdminDashboardHeader adminEmail={user.email || 'admin@thptqg'} />
      <AdminDashboardMainContent
        usersCount={usersCount || 0}
        testsCount={testsCount || 0}
        questionsCount={questionsCount || 0}
        materialsCount={materialsCount || 0}
      />
    </div>
  )
}
