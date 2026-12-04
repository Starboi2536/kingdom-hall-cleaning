'use client'
import { useState, useEffect, useRef } from 'react'
import { Check, Loader2, CheckSquare, AlertCircle } from 'lucide-react'

interface Task {
  id: string
  name: string
  sort_order: number
}

interface TaskListProps {
  tasks: Task[]
  initialCompletedIds: string[]
}

// A shared checklist for one area. Every tick or untick is saved straight
// away, so nothing is lost if someone closes the app, and everyone in the
// hall sees the same list (the page refreshes itself; see AutoRefresh).
export function TaskList({ tasks, initialCompletedIds }: TaskListProps) {
  const [completedIds, setCompletedIds] = useState<string[]>(initialCompletedIds)
  const [savingAll, setSavingAll]       = useState(false)
  const [error, setError]               = useState('')

  // Changes sent to the server but not confirmed yet: task id -> ticked?
  // While a save is in flight, fresh data from the server may not include
  // it yet, so these win over the server's list.
  const pending = useRef(new Map<string, boolean>())

  // When the page refreshes with new data from the server, show it,
  // but keep any changes that are still being saved
  useEffect(() => {
    const next = new Set(initialCompletedIds)
    pending.current.forEach((done, taskId) => {
      if (done) next.add(taskId)
      else next.delete(taskId)
    })
    setCompletedIds(Array.from(next))
  }, [initialCompletedIds])

  const sorted         = [...tasks].sort((a, b) => a.sort_order - b.sort_order)
  const completedCount = sorted.filter(t => completedIds.includes(t.id)).length
  const allComplete    = sorted.length > 0 && completedCount === sorted.length
  const progress       = sorted.length > 0
    ? Math.round((completedCount / sorted.length) * 100)
    : 0

  function setDone(taskIds: string[], done: boolean) {
    setCompletedIds(prev => {
      const next = new Set(prev)
      taskIds.forEach(id => (done ? next.add(id) : next.delete(id)))
      return Array.from(next)
    })
  }

  async function save(body: object) {
    try {
      const response = await fetch('/api/complete', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
      })
      return response.ok
    } catch {
      return false // no internet connection, for example
    }
  }

  // Tick or untick one task and save it immediately
  async function toggleTask(taskId: string) {
    if (pending.current.has(taskId)) return // already saving this one

    const done = !completedIds.includes(taskId)
    setError('')
    setDone([taskId], done)              // show the change straight away
    pending.current.set(taskId, done)

    const ok = await save({ taskId, completed: done })
    pending.current.delete(taskId)

    if (!ok) {
      setDone([taskId], !done)           // undo it on screen
      setError("Couldn't save that change. Check your connection and try again.")
    }
  }

  // Tick every remaining task in this area in one go
  async function completeAll() {
    const remaining = sorted.filter(t => !completedIds.includes(t.id)).map(t => t.id)
    if (remaining.length === 0) return

    setError('')
    setSavingAll(true)
    setDone(remaining, true)
    remaining.forEach(id => pending.current.set(id, true))

    const ok = await save({ type: 'batch', taskIds: remaining })
    remaining.forEach(id => pending.current.delete(id))
    setSavingAll(false)

    if (!ok) {
      setDone(remaining, false)
      setError("Couldn't save. Check your connection and try again.")
    }
  }

  return (
    <div>
      {/* Progress bar */}
      <div className="flex justify-between text-sm text-gray-500 mb-2">
        <span>{completedCount} of {sorted.length} complete</span>
        <span>{progress}%</span>
      </div>

      <div className="w-full h-2 bg-gray-200 rounded-full mb-4">
        <div
          className="h-2 rounded-full bg-blue-500 transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Task list */}
      <div className="space-y-2 mb-4">
        {sorted.map(task => {
          const done = completedIds.includes(task.id)
          return (
            <button
              key={task.id}
              onClick={() => toggleTask(task.id)}
              disabled={savingAll}
              aria-pressed={done}
              className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors cursor-pointer disabled:cursor-wait ${
                done
                  ? 'bg-green-50 border border-green-200'
                  : 'bg-gray-50 hover:bg-gray-100 border border-transparent'
              }`}
            >
              <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 ${
                done ? 'bg-green-500 border-green-500' : 'border-gray-300'
              }`}>
                {done && <Check className="h-3 w-3 text-white" />}
              </div>
              <span className={`text-sm ${
                done ? 'text-green-700 line-through' : 'text-gray-700'
              }`}>
                {task.name}
              </span>
            </button>
          )
        })}
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-3">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* Area status */}
      {sorted.length > 0 && (
        <div className="border-t border-gray-100 pt-3">
          {allComplete ? (
            <div className="flex items-center gap-2 text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
              <Check className="h-4 w-4 flex-shrink-0" />
              <span className="text-sm font-medium">Area complete</span>
            </div>
          ) : (
            <button
              onClick={completeAll}
              disabled={savingAll}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
            >
              {savingAll
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : <CheckSquare className="h-4 w-4" />
              }
              {savingAll ? 'Saving...' : 'Mark all done'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
