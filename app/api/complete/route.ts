import { NextResponse } from 'next/server'
import { createSupabaseAdminClient } from '@/lib/supabase-server'
import { getUser } from '@/lib/get-user'
import { checklistPeriodStart } from '@/lib/checklist'

type AdminClient = ReturnType<typeof createSupabaseAdminClient>

// This route uses the admin client, which skips Row Level Security.
// So the database will NOT stop a user from touching another hall's
// tasks: this route has to check it itself before writing anything.
async function tasksBelongToHall(supabase: AdminClient, taskIds: string[], hallId: string) {
  const uniqueIds = Array.from(new Set(taskIds))

  const { data, error } = await supabase
    .from('tasks')
    .select('id')
    .in('id', uniqueIds)
    .eq('hall_id', hallId)

  if (error || !data) return false
  return data.length === uniqueIds.length
}

function isListOfIds(value: unknown): value is string[] {
  return Array.isArray(value)
    && value.length <= 500
    && value.every((id) => typeof id === 'string' && id.length > 0)
}

// Records a completion unless the task is already complete in the
// current period. Returns the database error, or null if it worked.
//
// The check must use the same period as the pages that SHOW completions
// (checklistPeriodStart). It used to look at all of history, so a task
// done once on an earlier day could never be saved as done again.
async function markComplete(
  supabase: AdminClient,
  taskId: string,
  user: { email: string; hallId: string },
) {
  const { data: existing, error: lookupError } = await supabase
    .from('task_completions')
    .select('id')
    .eq('task_id', taskId)
    .eq('hall_id', user.hallId)
    .gte('completed_at', checklistPeriodStart().toISOString())
    .limit(1)

  if (lookupError) return lookupError
  if (existing && existing.length > 0) return null

  const { error } = await supabase
    .from('task_completions')
    .insert({
      task_id:    taskId,
      user_email: user.email,
      hall_id:    user.hallId,
    })

  return error
}

export async function POST(request: Request) {
  const user = await getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Never trust the request body: check its shape before using it
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const supabase = createSupabaseAdminClient()

  // Batch — called when someone clicks "Mark all done" for an area
  if (body.type === 'batch') {
    const { taskIds } = body
    if (!isListOfIds(taskIds)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }
    if (taskIds.length === 0) return NextResponse.json({ success: true })

    if (!(await tasksBelongToHall(supabase, taskIds, user.hallId))) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    for (const taskId of taskIds) {
      const error = await markComplete(supabase, taskId, user)
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  }

  // Single task — called whenever someone ticks or unticks a task
  const { taskId, completed } = body
  if (typeof taskId !== 'string' || typeof completed !== 'boolean') {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  if (!(await tasksBelongToHall(supabase, [taskId], user.hallId))) {
    return NextResponse.json({ error: 'Task not found' }, { status: 404 })
  }

  if (completed) {
    const error = await markComplete(supabase, taskId, user)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  } else {
    // Only undo the current period's completion. Earlier days are history
    // and stay in the database.
    const { error } = await supabase
      .from('task_completions')
      .delete()
      .eq('task_id',  taskId)
      .eq('hall_id',  user.hallId)
      .gte('completed_at', checklistPeriodStart().toISOString())

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
