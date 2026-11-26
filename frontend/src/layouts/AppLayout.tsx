import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Bell, BriefcaseBusiness, LayoutDashboard, ListChecks, Menu, Search, Settings, UserRound, X } from 'lucide-react'
import { getApiErrorMessage } from '../services/apiError'
import {
  fetchNotifications,
  NOTIFICATIONS_UPDATED_EVENT,
} from '../services/dashboard'

const navItems = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/applications', label: 'Applications', icon: ListChecks },
  { to: '/app/resumes', label: 'Resumes', icon: BriefcaseBusiness },
  { to: '/app/resume-analyzer', label: 'Resume Analyzer', icon: Search },
  { to: '/app/interview', label: 'Interview Prep', icon: UserRound },
  { to: '/app/job-analyzer', label: 'Job Analyzer', icon: Search },
]

export function AppLayout() {
  const [open, setOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [notificationError, setNotificationError] = useState('')
  const location = useLocation()

  useEffect(() => {
    let active = true
    async function refreshUnreadCount() {
      try {
        const result = await fetchNotifications()
        if (!active) return
        setUnreadCount(result.unread_count)
        setNotificationError('')
      } catch (reason) {
        if (active) setNotificationError(getApiErrorMessage(reason, 'Unread notification count is unavailable.'))
      }
    }
    void refreshUnreadCount()
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, refreshUnreadCount)
    return () => {
      active = false
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, refreshUnreadCount)
    }
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-[#f6f8fc] dark:bg-slate-950">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white transition-transform dark:border-slate-800 dark:bg-slate-900 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between px-5">
          <Link to="/app/dashboard" className="flex items-center gap-2 font-bold"><span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-600 text-white"><BriefcaseBusiness size={20} /></span>CareerTrack <span className="text-indigo-600">AI</span></Link>
          <button type="button" className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation"><X size={20} /></button>
        </div>
        <nav className="space-y-1 px-3 py-4" aria-label="Application navigation">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-4 left-3 right-3 space-y-1">
          <Link to="/app/notifications" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"><Bell size={18} /> Notifications</Link>
          <Link to="/app/settings" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"><Settings size={18} /> Settings</Link>
        </div>
      </aside>
      {open && <button type="button" className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation overlay" />}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
          <button type="button" className="grid h-10 w-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <div className="hidden text-sm text-slate-500 sm:block" aria-label="Current location">{location.pathname.replace('/app/', '').replaceAll('/', ' / ')}</div>
          <Link to="/app/notifications" className="relative mr-2 grid h-10 w-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" aria-label={notificationError ? notificationError : `Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`} title={notificationError || 'Notifications'}>
            <Bell size={19} />
            {(unreadCount > 0 || notificationError) && <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{notificationError ? '!' : unreadCount > 99 ? '99+' : unreadCount}</span>}
          </Link>
          <Link to="/app/profile" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"><span className="grid h-8 w-8 place-items-center rounded-full bg-slate-200 text-slate-600"><UserRound size={16} /></span><span className="hidden text-sm font-semibold text-slate-700 dark:text-slate-200 sm:block">Account</span></Link>
        </header>
        <main className="container-shell py-6 sm:py-8"><Outlet /></main>
      </div>
    </div>
  )
}
