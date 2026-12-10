// instrumentation-client.ts
// Runs in the browser before the app starts. Turns on Sentry error tracking
// for errors in the browser when NEXT_PUBLIC_SENTRY_DSN is set
// (lib/sentry-options.ts).
//
// Sentry's code (about 90 KB) is loaded only when tracking is on, and after
// the page itself, so members' phones don't download it for nothing and
// the first screen isn't slower.
import { sentryOptions } from '@/lib/sentry-options'

const options = sentryOptions()

if (options.enabled) {
  import('@sentry/nextjs').then((Sentry) => Sentry.init(options))
}
