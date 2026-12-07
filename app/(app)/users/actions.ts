'use server'

import { createSupabaseAdminClient } from '@/lib/supabase-server'
import { getUser } from '@/lib/get-user'
import { hasRole } from '@/lib/require-role'
import { isDemoAccount, DEMO_BLOCKED_MESSAGE } from '@/lib/demo'
import { passwordProblem } from '@/lib/password-rules'
import { revalidatePath } from 'next/cache'

// Roles an admin may give out from the Users page.
// SUPER_ADMIN is deliberately not in this list.
const ASSIGNABLE_ROLES = ['VOLUNTEER', 'OVERSEER', 'ADMIN']

type AdminClient = ReturnType<typeof createSupabaseAdminClient>

// Every action in this file uses the admin client, which skips Row Level
// Security. The database will not stop anything, so the permission checks
// below are the only protection.
//
// Returns an error message if `admin` may not manage the target user,
// or null if they may. It "fails closed": if the target can't be found
// or anything is unexpected, the answer is no.
async function checkCanManageMember(
  supabase: AdminClient,
  admin: { role: string; hallId: string },
  targetId: string,
): Promise<string | null> {
  const { data: target, error } = await supabase
    .from('profiles')
    .select('role, hall_id')
    .eq('id', targetId)
    .single()

  if (error || !target) return 'User not found'

  // Nobody can change a Super Admin from here
  if (target.role === 'SUPER_ADMIN') return 'Super Admin accounts cannot be changed from here'

  // A regular admin can only manage users in their own hall
  if (admin.role === 'ADMIN' && target.hall_id !== admin.hallId) return 'Unauthorized'

  return null
}

export async function createUser(formData: FormData) {
  const admin = await getUser()
  if (!admin || !hasRole(admin.role, 'ADMIN')) return { error: 'Unauthorized' }
  if (isDemoAccount(admin.email)) return { error: DEMO_BLOCKED_MESSAGE }

  const full_name = formData.get('full_name') as string
  const email     = formData.get('email') as string
  const password  = formData.get('password') as string
  const role      = formData.get('role') as string

  if (!full_name || !email || !password || !role) {
    return { error: 'All fields are required' }
  }

  // Only accept the roles the form offers. This also blocks SUPER_ADMIN.
  if (!ASSIGNABLE_ROLES.includes(role)) {
    return { error: 'Choose Volunteer, Overseer or Admin' }
  }

  const problem = passwordProblem(password)
  if (problem) return { error: problem }

  const supabase = createSupabaseAdminClient()

  const { data: newUser, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  })

  if (authError) return { error: authError.message }
  if (!newUser.user) return { error: 'Failed to create user' }

  const { error: profileError } = await supabase
    .from('profiles')
    .insert({
      id:       newUser.user.id,
      full_name,
      role,
      hall_id:  admin.hallId,
    })

  if (profileError) {
    await supabase.auth.admin.deleteUser(newUser.user.id)
    return { error: profileError.message }
  }

  revalidatePath('/users')
  return { success: true }
}

export async function deleteUser(id: string) {
  const admin = await getUser()
  if (!admin || !hasRole(admin.role, 'ADMIN')) return { error: 'Unauthorized' }
  if (isDemoAccount(admin.email)) return { error: DEMO_BLOCKED_MESSAGE }

  const supabase = createSupabaseAdminClient()

  const problem = await checkCanManageMember(supabase, admin, id)
  if (problem) return { error: problem }

  const { error } = await supabase.auth.admin.deleteUser(id)
  if (error) return { error: error.message }

  revalidatePath('/users')
  return { success: true }
}

export async function resetMemberPassword(id: string, newPassword: string) {
  const admin = await getUser()
  if (!admin || !hasRole(admin.role, 'ADMIN')) return { error: 'Unauthorized' }
  if (isDemoAccount(admin.email)) return { error: DEMO_BLOCKED_MESSAGE }

  const passwordError = passwordProblem(newPassword)
  if (passwordError) return { error: passwordError }

  const supabase = createSupabaseAdminClient()

  const problem = await checkCanManageMember(supabase, admin, id)
  if (problem) return { error: problem }

  const { error } = await supabase.auth.admin.updateUserById(id, {
    password: newPassword,
  })

  if (error) return { error: error.message }
  return { success: true }
}
