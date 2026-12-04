// lib/demo.ts
// The demo accounts below are listed in the README so visitors and
// recruiters can try the app. Because anyone on the internet can log in
// as them, they must not be able to change passwords or manage users:
// otherwise one visitor could lock everyone else out of the demo.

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
