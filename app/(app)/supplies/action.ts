'use server'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { getUser } from '@/lib/get-user'
import { hasRole } from '@/lib/require-role'
import { revalidatePath } from 'next/cache'

// The Supplies page is for Overseers and above (see app/supplies/page.tsx).
// But a server action can be called directly, without opening the page,
// so every action here checks the role again. Hiding a page or a button
// is not security; the check on the server is.
async function getSupplyManager() {
  const user = await getUser()
  if (!user || !hasRole(user.role, 'OVERSEER')) return null
  return user
}

export async function adjustStock(id: string, amount: number) {
  const user = await getSupplyManager()
  if (!user) return { error: 'Unauthorized' }
  if (!Number.isFinite(amount)) return { error: 'Invalid amount' }

  const supabase = await createSupabaseServerClient()

  const { data: supply } = await supabase
    .from('supplies')
    .select('current_stock')
    .eq('id', id)
    .eq('hall_id', user.hallId)
    .single()

  if (!supply) return { error: 'Supply not found' }

  const newStock = Math.max(0, supply.current_stock + amount)

  const { error } = await supabase
    .from('supplies')
    .update({ current_stock: newStock })
    .eq('id', id)
    .eq('hall_id', user.hallId)

  if (error) return { error: error.message }
  revalidatePath('/supplies')
  return { success: true }
}

export async function addSupply(formData: FormData) {
  const user = await getSupplyManager()
  if (!user) return { error: 'Unauthorized' }

  const currentStock = parseInt(formData.get('current_stock') as string)
  const minStock     = parseInt(formData.get('min_stock') as string)

  if (Number.isNaN(currentStock) || Number.isNaN(minStock)) {
    return { error: 'Stock levels must be numbers' }
  }

  const supabase = await createSupabaseServerClient()

  const { error } = await supabase
    .from('supplies')
    .insert({
      name:          formData.get('name') as string,
      current_stock: currentStock,
      min_stock:     minStock,
      unit:          formData.get('unit') as string,
      category:      formData.get('category') as string,
      hall_id:       user.hallId,
    })

  if (error) return { error: error.message }
  revalidatePath('/supplies')
  return { success: true }
}

export async function deleteSupply(id: string) {
  const user = await getSupplyManager()
  if (!user) return { error: 'Unauthorized' }

  const supabase = await createSupabaseServerClient()

  const { error } = await supabase
    .from('supplies')
    .delete()
    .eq('id', id)
    .eq('hall_id', user.hallId)

  if (error) return { error: error.message }
  revalidatePath('/supplies')
  return { success: true }
}
