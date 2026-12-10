// lib/demo.ts
// The demo accounts below were listed in the README so visitors and
// recruiters could try the app. Because anyone on the internet could log
// in as them, they must not be able to change passwords or manage users:
// otherwise one visitor could lock everyone else out of the demo.
//
// Since December 2026 they are locked (banned in Supabase Auth) while real
// halls pilot the app, and their passwords are gone from the README. Their
// passwords are still in the Git history, so this check stays in place in
// case they are ever unlocked.

const DEMO_ACCOUNT_EMAILS = [
  'adminex@gmail.com',
  'member@gmail.com',
  'member2@gmail.com',
]

export const DEMO_BLOCKED_MESSAGE =
  'This is a shared demo account, so this action is turned off.'

export function isDemoAccount(email: string | null | undefined) {
  if (!email) return false
  return DEMO_ACCOUNT_EMAILS.includes(email.trim().toLowerCase())
}
