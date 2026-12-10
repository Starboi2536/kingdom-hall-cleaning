// lib/sentry-options.ts
// Sentry error tracking settings, shared by the browser, the server and
// middleware (see instrumentation.ts and instrumentation-client.ts).
//
// Error tracking stays OFF until NEXT_PUBLIC_SENTRY_DSN is set in Vercel
// (Settings -> Environment Variables), then redeployed. The DSN only says
// where to send error reports. It is meant to be public, not a secret.
//
// Privacy (POPIA): no IP addresses, cookies, headers or form data are sent
// (sendDefaultPii: false), there is no session replay and no performance
// tracing. A report holds the error, where in the code it happened, and
// the page address.
export function sentryOptions() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN
  return {
    dsn,
    enabled: Boolean(dsn),
    // "production" or "preview" on Vercel, so test copies are told apart.
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
    sendDefaultPii: false,
  }
}
