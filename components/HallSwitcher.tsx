// components/HallSwitcher.tsx
// "View Hall As" on the Super Admin page: one button per hall. Picking a
// hall makes every page (dashboard, areas, supplies, users, settings) show
// and change that hall, as if you belonged to it, until you pick your own
// hall again. The choice is forgotten after 24 hours.
import { switchHall } from '@/app/(app)/super-admin/switch-hall'
import { ArrowLeftRight } from 'lucide-react'

interface Props {
  halls: { id: string; name: string }[]
  currentHallId: string // the hall the app is showing now
  ownHallId: string     // the hall the Super Admin's account belongs to
}

export function HallSwitcher({ halls, currentHallId, ownHallId }: Props) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center gap-2 mb-1">
        <ArrowLeftRight className="h-4 w-4 text-blue-600" />
        <h2 className="font-semibold text-gray-900 text-sm">View Hall As</h2>
      </div>
      <p className="text-xs text-gray-500 mb-3">
        Pick a hall to see and manage its checklist, supplies and members as if you belonged to it.
      </p>

      <div className="flex flex-wrap gap-2">
        {halls.map(hall => {
          const active = hall.id === currentHallId
          return (
            <form key={hall.id} action={switchHall}>
              <input type="hidden" name="hallId" value={hall.id} />
              <button
                type="submit"
                disabled={active}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-blue-600 text-white cursor-default'
                    : 'border border-gray-300 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {hall.name.trim()}
                {hall.id === ownHallId && ' (your hall)'}
              </button>
            </form>
          )
        })}
      </div>
    </div>
  )
}
