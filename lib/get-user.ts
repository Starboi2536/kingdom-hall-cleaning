// lib/get-user.ts
import { cache } from 'react'
import { createSupabaseServerClient } from '@/lib/supabase-server'

// The logged-in user with their role and hall, or null.
//
// Wrapped in React's cache() so that within ONE page load it only asks
// Supabase once, however many places call it. The logged-in layout and the
// page inside it both call getUser(); without cache() that was two lookups
// per page.
export const getUser = cache(async () => {
  const supabase = await createSupabaseServerClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, role, hall_id, halls(name)')
    .eq('id', user.id)
    .single()

  if (!profile) return null

  return {
    id:       user.id,
    email:    user.email ?? '',
    fullName: profile.full_name,
    role:     profile.role as 'VOLUNTEER' | 'OVERSEER' | 'ADMIN' | 'SUPER_ADMIN',
    hallId:   profile.hall_id,
    hallName: (profile.halls as any)?.name ?? '',
  }
})
