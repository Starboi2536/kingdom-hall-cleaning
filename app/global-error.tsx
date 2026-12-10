'use client'
// app/global-error.tsx
// Shown when the app crashes so badly that even the main layout can't
// render. It reports the error to Sentry and offers a retry. Sentry is
// only loaded when it's turned on (lib/sentry-options.ts). The normal
// styles aren't loaded here, so it uses inline styles.
import { useEffect } from 'react'
import { sentryOptions } from '@/lib/sentry-options'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    if (!sentryOptions().enabled) return
    import('@sentry/nextjs').then((Sentry) => Sentry.captureException(error))
  }, [error])

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#f9fafb' }}>
        <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ textAlign: 'center', maxWidth: 360 }}>
            <h1 style={{ fontSize: 20, color: '#111827' }}>Something went wrong</h1>
            <p style={{ color: '#6b7280', fontSize: 14 }}>
              Please try again. If it keeps happening, tell your hall&apos;s admin.
            </p>
            <button
              onClick={() => reset()}
              style={{ marginTop: 12, padding: '8px 16px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontSize: 14, cursor: 'pointer' }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  )
}
