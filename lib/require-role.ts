// lib/require-role.ts
// Call this at the top of any page that requires a specific role.
// If the user does not have permission, they are redirected away.

import { redirect } from 'next/navigation'
import { getUser } from '@/lib/get-user'

export type Role = 'VOLUNTEER' | 'OVERSEER' | 'ADMIN' | 'SUPER_ADMIN'

// Role hierarchy — ADMIN can access OVERSEER pages, OVERSEER can access VOLUNTEER pages
const hierarchy: Record<Role, number> = {
  VOLUNTEER: 1,
  OVERSEER:  2,
  ADMIN:     3,
  SUPER_ADMIN:4,
}

// True if `role` is at least `minimum`. Unknown roles count as level 0,
// so they never pass. Use this inside server actions and API routes.
export function hasRole(role: string, minimum: Role) {
  return (hierarchy[role as Role] ?? 0) >= hierarchy[minimum]
}

export async function requireRole(minimum: Role) {
  const user = await getUser()

  if (!user) redirect('/login')

  if (!hasRole(user.role, minimum)) redirect('/')

  return user
}