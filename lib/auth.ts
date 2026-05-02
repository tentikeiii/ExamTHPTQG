import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function requireAuthenticated() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  return { supabase, user }
}

export async function requireAdmin() {
  const { supabase, user } = await requireAuthenticated()
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.role !== 'admin') {
    redirect('/dashboard')
  }

  return { supabase, user, profile }
}
