// lib/get-user.ts
import { cache } from 'react'
import { cookies } from 'next/headers'
import { createSupabaseServerClient } from '@/lib/supabase-server'

// The cookie that remembers which hall a Super Admin chose under
// "View Hall As" on the Super Admin page.
export const VIEW_HALL_COOKIE = 'super_admin_hall_override'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// The logged-in user with their role and hall, or null.
//
// Wrapped in React's cache() so that within ONE page load it only asks
// Supabase once, however many places call it. The logged-in layout and the
// page inside it both call getUser(); without cache() that was two lookups
// per page.
//
// hallId / hallName are the hall the app should show and change. For
// everyone that's their own hall, except a Super Admin who has picked
// another one under "View Hall As": then it's that hall, so every page and
// server action works on it without any changes of its own. ownHallId is
// always the hall the account really belongs to.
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

  const role = profile.role as 'VOLUNTEER' | 'OVERSEER' | 'ADMIN' | 'SUPER_ADMIN'
  const ownHallId: string = profile.hall_id
  // halls(name) joins each profile to ONE hall, so Supabase returns a single
  // object. Without generated database types it can't know that, and types
  // the join as a list, so both shapes are handled here.
  const joinedHall = profile.halls as unknown as { name: string } | { name: string }[] | null
  const ownHallName: string =
    (Array.isArray(joinedHall) ? joinedHall[0]?.name : joinedHall?.name) ?? ''

  let hallId = ownHallId
  let hallName = ownHallName

  // Anyone can put any value in their own cookies, so the cookie is only
  // listened to for a Super Admin, and only if the hall really exists.
  // Otherwise it's ignored and they see their own hall.
  if (role === 'SUPER_ADMIN') {
    const chosen = (await cookies()).get(VIEW_HALL_COOKIE)?.value
    if (chosen && chosen !== ownHallId && UUID.test(chosen)) {
      const { data: hall } = await supabase
        .from('halls')
        .select('id, name')
        .eq('id', chosen)
        .maybeSingle()
      if (hall) {
        hallId = hall.id
        hallName = hall.name
      }
    }
  }

  return {
    id:       user.id,
    email:    user.email ?? '',
    fullName: profile.full_name,
    role,
    hallId,
    hallName,
    ownHallId,
    isViewingOtherHall: hallId !== ownHallId,
  }
})
