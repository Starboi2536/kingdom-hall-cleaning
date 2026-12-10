'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Home, MapPin, Package, Settings, Menu, X, CheckSquare, Users, Shield, MessageSquare } from 'lucide-react'
import { LogoutButton } from '@/components/LogoutButton'

// "Send feedback" opens the feedback form (a Google Form) in a new tab. It
// only shows once NEXT_PUBLIC_FEEDBACK_URL is set in Vercel and the app is
// redeployed, and only for an https:// address.
const rawFeedbackUrl = process.env.NEXT_PUBLIC_FEEDBACK_URL
const feedbackUrl = rawFeedbackUrl?.startsWith('https://') ? rawFeedbackUrl : null

// Hiding a link is only for tidiness: every page and server action checks
// the role again on the server, so a hidden link is never the protection.
//
// The Super Admin link shows for the Super Admin and nobody else. It used
// to be hidden from everyone, but then the page (Create Hall, View Hall As)
// could only be opened by typing its address, which the installed phone
// app has no bar for. The page still only opens for SUPER_ADMIN, because
// it calls requireRole('SUPER_ADMIN').
const allNavItems = [
  { href: '/',         label: 'Dashboard', icon: Home,     roles: ['VOLUNTEER','OVERSEER','ADMIN','SUPER_ADMIN'] },
  { href: '/areas',    label: 'Areas',     icon: MapPin,   roles: ['VOLUNTEER','OVERSEER','ADMIN','SUPER_ADMIN'] },
  { href: '/supplies', label: 'Supplies',  icon: Package,  roles: ['OVERSEER','ADMIN','SUPER_ADMIN'] },
  { href: '/users',    label: 'Users',     icon: Users,    roles: ['ADMIN','SUPER_ADMIN'] },
  { href: '/settings', label: 'Settings',  icon: Settings, roles: ['ADMIN','SUPER_ADMIN','OVERSEER','VOLUNTEER'] },
  { href: '/super-admin', label: 'Super Admin', icon: Shield, roles: ['SUPER_ADMIN'] },
]

interface SidebarProps {
  fullName: string
  role:     string
  hallName: string
}

// The logged-in layout (app/(app)/layout.tsx) loads the user on the server
// and passes their details in. Before, the sidebar fetched them again from
// the browser, and until that answer came back it showed EVERY link,
// including Super Admin, to everyone.
export function Sidebar({ fullName, role, hallName }: SidebarProps) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  const navItems = allNavItems.filter(item => item.roles.includes(role))

  function SidebarContent() {
    return (
      <nav className="flex flex-col h-full bg-white border-r border-gray-200 w-64">

        {/* Hall name + logged in user */}
        <div className="flex items-center gap-3 p-5 border-b border-gray-100">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
            <CheckSquare className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-gray-900 text-sm truncate">
              {hallName || 'KH Cleaning'}
            </p>
            <p className="text-xs text-gray-400 truncate">
              {fullName}
            </p>
          </div>
        </div>

        {/* Navigation links */}
        <ul className="flex-1 p-3 space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {label}
                </Link>
              </li>
            )
          })}
        </ul>

        {/* Feedback form (only when NEXT_PUBLIC_FEEDBACK_URL is set) */}
        {feedbackUrl && (
          <div className="px-3 pb-3">
            <a
              href={feedbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
            >
              <MessageSquare className="h-5 w-5 shrink-0" />
              Send feedback
            </a>
          </div>
        )}

        {/* Role badge */}
        {role && (
            <div className="px-5 py-3 border-t border-gray-100">
               <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                 role === 'SUPER_ADMIN' ? 'bg-red-100 text-red-700' :
                 role === 'ADMIN'       ? 'bg-purple-100 text-purple-700' :
                 role === 'OVERSEER'    ? 'bg-blue-100 text-blue-700' :
                               'bg-gray-100 text-gray-600'
                }`}>
                  {role === 'SUPER_ADMIN' ? 'Super Admin' : role.charAt(0) + role.slice(1).toLowerCase()}
              </span>
            </div>
          )}

        {/* Logout */}
        <div className="p-3 border-t border-gray-100">
          <LogoutButton />
        </div>
      </nav>
    )
  }

  return (
    <>
      {/* Desktop — fixed sidebar */}
      <div className="hidden md:flex">
        <SidebarContent />
      </div>

      {/* Mobile — top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-200">
        <button
          onClick={() => setOpen(!open)}
          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <p className="font-bold text-gray-900 text-sm truncate">
          {hallName || 'KH Cleaning'}
        </p>
      </div>

      {/* Mobile — overlay + slide-in drawer */}
      {open && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/40"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-64 h-full bg-white shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            <SidebarContent />
          </div>
        </div>
      )}
    </>
  )
}