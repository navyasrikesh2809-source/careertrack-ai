import { Link, Outlet } from 'react-router-dom'
import { BriefcaseBusiness, Moon } from 'lucide-react'

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="container-shell flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-slate-950" aria-label="CareerTrack AI home">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-600 text-white"><BriefcaseBusiness size={20} /></span>
            <span>CareerTrack <span className="text-indigo-600">AI</span></span>
          </Link>
          <nav className="flex items-center gap-2" aria-label="Public navigation">
            <button type="button" className="grid h-10 w-10 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Theme preference" disabled title="Theme controls require the application settings module">
              <Moon size={18} />
            </button>
            <Link className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:block" to="/login">Sign in</Link>
            <Link className="rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700" to="/register">Get started</Link>
          </nav>
        </div>
      </header>
      <main><Outlet /></main>
    </div>
  )
}
