// app/(app)/layout.tsx
// The layout for every page you see after logging in: the sidebar plus the
// page itself.
//
// The brackets in the folder name "(app)" make it a route group. It groups
// pages under this layout WITHOUT adding "/app" to their web address, so
// app/(app)/areas/page.tsx is still /areas. The login page lives outside
// this group, so it never gets the sidebar.
import { Sidebar } from '@/components/Sidebar'
import { LogoutButton } from '@/components/LogoutButton'
import { ViewingHallBanner } from '@/components/ViewingHallBanner'
import { getUser } from '@/lib/get-user'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // middleware.ts has already sent anyone who isn't logged in to /login.
  // getUser() can still return nothing if someone has a login but no
  // profile (no hall or role). Redirecting them to /login would loop,
  // because the middleware sends logged-in people away from /login. So
  // tell them what's wrong instead.
  const user = await getUser()

  if (!user) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-xl border border-gray-200 p-6 text-center">
          <h1 className="font-semibold text-gray-900 mb-2">Your account isn&apos;t set up yet</h1>
          <p className="text-sm text-gray-500 mb-4">
            It isn&apos;t linked to a Kingdom Hall. Ask your hall&apos;s admin to add you from the Users page.
          </p>
          <LogoutButton />
        </div>
      </main>
    )
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar fullName={user.fullName} role={user.role} hallName={user.hallName} />
      <main className="flex-1 md:ml-64 pt-14 md:pt-0">
        {user.isViewingOtherHall && (
          <ViewingHallBanner hallName={user.hallName} ownHallId={user.ownHallId} />
        )}
        {children}
      </main>
    </div>
  )
}
