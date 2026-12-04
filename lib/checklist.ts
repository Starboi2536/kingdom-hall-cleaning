// lib/checklist.ts
// One place that decides what the "current" checklist is.
//
// The code that SAVES a completion (app/api/complete) and the code that
// SHOWS completions (dashboard, areas page) must agree on when the
// checklist last reset. Before, each file worked it out separately and
// they disagreed, so saved ticks could disappear. Everything now uses
// checklistPeriodStart() from here. To change when the checklist resets,
// change this one function.

import { createSupabaseAdminClient } from '@/lib/supabase-server'

const SAST_OFFSET_MS = 2 * 60 * 60 * 1000 // South Africa is UTC+2 all year

// The checklist resets every day at midnight South African time.
// Returns that moment as a normal (UTC) Date.
export function checklistPeriodStart(now: Date = new Date()): Date {
  // Move the clock to SA time, cut it back to midnight, then move it back to UTC
  const sa = new Date(now.getTime() + SAST_OFFSET_MS)
  const saMidnight = Date.UTC(sa.getUTCFullYear(), sa.getUTCMonth(), sa.getUTCDate())
  return new Date(saMidnight - SAST_OFFSET_MS)
}

// IDs of the tasks completed in the current period, for one hall.
// Every member of the hall sees the same list, whatever their role.
//
// This uses the admin client, which skips Row Level Security, so the
// hall_id filter below is what keeps halls apart. Never remove it.
export async function getCompletedTaskIds(hallId: string): Promise<string[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('task_completions')
    .select('task_id')
    .eq('hall_id', hallId)
    .gte('completed_at', checklistPeriodStart().toISOString())

  if (error) throw new Error(`Could not load completed tasks: ${error.message}`)

  // A task can have more than one row (for example, two people ticked it
  // at the same moment), so count each task once
  return Array.from(new Set((data ?? []).map((row) => row.task_id as string)))
}
