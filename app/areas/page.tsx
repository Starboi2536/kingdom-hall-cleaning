// app/areas/page.tsx
import { TaskList } from '@/components/TaskList'
import { AutoRefresh } from '@/components/AutoRefresh'
import { MapPin } from 'lucide-react'
import { getUser } from '@/lib/get-user'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { getCompletedTaskIds, checklistPeriodLabel } from '@/lib/checklist'

export const revalidate = 0

export default async function AreasPage() {
  const user = await getUser()
  if (!user) return null

  const supabase = await createSupabaseServerClient()

  const [{ data: areas }, completedTaskIds] = await Promise.all([
    supabase
      .from('areas')
      .select('id, name, description, tasks(id, name, sort_order)')
      .eq('hall_id', user.hallId)
      .order('name'),
    getCompletedTaskIds(user.hallId),
  ])

  return (
    <div className="p-6 lg:p-8">
      <AutoRefresh />
      <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900 mb-1">
        <MapPin className="h-6 w-6 text-blue-600" />
        Cleaning Areas
      </h1>
      <p className="text-gray-500 text-sm mb-8">
        This week&apos;s checklist, started {checklistPeriodLabel()}. It resets every Monday.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {areas?.map(area => (
          <div key={area.id} className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              {area.name}
            </h2>
            <TaskList
              tasks={area.tasks}
              initialCompletedIds={completedTaskIds}
            />
          </div>
        ))}
      </div>
    </div>
  )
}