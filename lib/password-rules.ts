// lib/password-rules.ts
// The one place that decides what counts as an acceptable password.
//
// Every form that sets a password (add a member, reset a member's password,
// change your own, create a new hall's admin) uses these, both in the
// browser (instant feedback) and on the server (the real check, because
// anything in the browser can be bypassed). Before, each form had its own
// "6 characters" check, and adding a member or a hall had no server check.
//
// Keep these in step with Supabase: Authentication > Sign In / Providers >
// Email > "Minimum password length" and "Password Requirements". If the two
// disagree, the stricter one wins and members see confusing errors.

export const MIN_PASSWORD_LENGTH = 10

export const PASSWORD_HINT =
  `At least ${MIN_PASSWORD_LENGTH} characters, with an upper-case letter, a lower-case letter and a number`

// Returns what's wrong with the password, or null if it's acceptable
export function passwordProblem(password: unknown): string | null {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password needs an upper-case letter, a lower-case letter and a number'
  }
  return null
}
