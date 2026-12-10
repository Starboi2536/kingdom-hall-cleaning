// instrumentation.ts
// Next.js runs register() once when the server starts. It turns on Sentry
// error tracking when NEXT_PUBLIC_SENTRY_DSN is set (lib/sentry-options.ts);
// otherwise Sentry isn't even loaded.
//
// Only on the Node.js server, where pages, server actions and API routes
// run. Not in middleware (the edge runtime): Sentry would nearly double the
// size of the login check that runs before every request. The runtime
// check stands alone in its own `if` so the build can drop Sentry from the
// middleware bundle entirely.
import type { Instrumentation } from 'next'
import { sentryOptions } from '@/lib/sentry-options'

const options = sentryOptions()

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    if (options.enabled) {
      const Sentry = await import('@sentry/nextjs')
      Sentry.init(options)
    }
  }
}

// Reports errors thrown while rendering pages, in server actions and in
// API routes.
export const onRequestError: Instrumentation.onRequestError = async (...args) => {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    if (options.enabled) {
      const Sentry = await import('@sentry/nextjs')
      Sentry.captureRequestError(...args)
    }
  }
}
