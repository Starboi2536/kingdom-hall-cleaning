// components/ViewingHallBanner.tsx
// Shown at the top of every page while a Super Admin is viewing a hall
// other than their own ("View Hall As"), so it's always clear whose data
// they are looking at and changing.
import { switchHall } from '@/app/(app)/super-admin/switch-hall'
import { Eye } from 'lucide-react'

export function ViewingHallBanner({ hallName, ownHallId }: { hallName: string; ownHallId: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-2 bg-amber-50 border-b border-amber-200 text-sm">
      <p className="flex items-center gap-2 text-amber-800">
        <Eye className="h-4 w-4 shrink-0" />
        <span>
          Viewing <strong>{hallName.trim()}</strong> as Super Admin. Changes you make apply to this hall.
        </span>
      </p>
      <form action={switchHall}>
        <input type="hidden" name="hallId" value={ownHallId} />
        <button
          type="submit"
          className="px-3 py-1 rounded-lg border border-amber-300 text-amber-800 hover:bg-amber-100 text-xs font-medium transition-colors"
        >
          Back to my hall
        </button>
      </form>
    </div>
  )
}
