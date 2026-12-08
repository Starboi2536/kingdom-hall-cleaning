'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getUser, VIEW_HALL_COOKIE } from '@/lib/get-user'

// "View Hall As": remember which hall the Super Admin wants to work in.
// Called by the hall buttons on the Super Admin page and by the
// "Back to my hall" button in the banner. getUser() reads the cookie on
// every page load, and checks again that the user is a Super Admin and
// that the hall exists.
export async function switchHall(formData: FormData) {
  const user = await getUser()
  if (!user || user.role !== 'SUPER_ADMIN') return

  const hallId = formData.get('hallId')
  const cookieStore = await cookies()

  if (typeof hallId !== 'string' || !hallId || hallId === user.ownHallId) {
    // Back to the Super Admin's own hall
    cookieStore.delete(VIEW_HALL_COOKIE)
  } else {
    cookieStore.set(VIEW_HALL_COOKIE, hallId, {
      httpOnly: true,                                  // page scripts can't read it
      secure:   process.env.NODE_ENV === 'production', // only sent over https
      sameSite: 'lax',
      maxAge:   60 * 60 * 24,                          // forgets after 24 hours
    })
  }

  // Go to the dashboard, which now shows the chosen hall
  redirect('/')
}
