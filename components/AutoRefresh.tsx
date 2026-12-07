'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

// Fetches the page's data again from the server, so everyone in the hall
// sees each other's ticks without reloading. It runs every `intervalMs`
// while the tab is visible, and straight away when someone comes back to
// the app (for example, unlocking their phone).
//
// router.refresh() only re-runs the server part of the page. Anything
// typed or ticked on screen is kept.
export function AutoRefresh({ intervalMs = 30_000 }: { intervalMs?: number }) {
  const router = useRouter()

  useEffect(() => {
    function refreshIfVisible() {
      if (document.visibilityState === 'visible') router.refresh()
    }

    const timer = setInterval(refreshIfVisible, intervalMs)
    document.addEventListener('visibilitychange', refreshIfVisible)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshIfVisible)
    }
  }, [router, intervalMs])

  return null
}
