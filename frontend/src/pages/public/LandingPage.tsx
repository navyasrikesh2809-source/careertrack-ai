import { Link } from 'react-router-dom'
import { ArrowRight, BriefcaseBusiness, BrainCircuit, ChartNoAxesCombined, ClipboardCheck, FileText, MessageSquareText } from 'lucide-react'

const features = [
  { icon: BriefcaseBusiness, title: 'Application tracking', text: 'Organize every role, status, deadline, note, and interview in one place.' },
  { icon: FileText, title: 'Resume workspace', text: 'Store resumes securely and keep your primary document ready.' },
  { icon: BrainCircuit, title: 'AI resume analysis', text: 'Turn resume text into structured, clearly labeled improvement guidance.' },
  { icon: MessageSquareText, title: 'Interview practice', text: 'Prepare by role, experience level, and original practice categories.' },
]

export function LandingPage() {
  return (
    <>
      <section className="overflow-hidden border-b border-slate-100 bg-white py-16 sm:py-24">
        <div className="container-shell grid items-center gap-12 lg:grid-cols-[1.1fr_.9fr]">
          <div>
            <div className="mb-5 inline-flex rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700">Career organization, intelligently</div>
            <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight text-slate-950 sm:text-6xl">Manage your job search with clarity.</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">Track applications, understand your resume, prepare for interviews, and monitor progress from one professional workspace.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700">Start organizing <ArrowRight size={18} /></Link>
              <a href="#features" className="inline-flex min-h-12 items-center rounded-lg border border-slate-200 px-5 font-semibold text-slate-700 hover:bg-slate-50">Explore features</a>
            </div>
          </div>
          <div className="card p-5 sm:p-7" aria-label="Career dashboard preview">
            <div className="mb-6 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Career overview</p><p className="mt-1 text-xl font-bold">Your next step</p></div><ChartNoAxesCombined className="text-indigo-600" /></div>
            <div className="grid grid-cols-2 gap-3">
              {['Applications', 'Interviews', 'Resumes', 'AI reports'].map((label) => (
                <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-4"><p className="text-2xl font-bold text-slate-900">—</p><p className="mt-1 text-xs font-semibold text-slate-500">{label}</p></div>
              ))}
            </div>
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">Statistics appear after the data and account APIs are connected.</div>
          </div>
        </div>
      </section>
      <section id="features" className="py-16 sm:py-20">
        <div className="container-shell">
          <div className="max-w-xl"><p className="text-sm font-bold text-indigo-600">Built for the full search</p><h2 className="mt-2 text-3xl font-bold text-slate-950">One workspace from application to offer</h2></div>
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, text }) => <article key={title} className="card p-5"><div className="grid h-11 w-11 place-items-center rounded-lg bg-indigo-50 text-indigo-600"><Icon size={21} /></div><h3 className="mt-5 font-bold text-slate-900">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{text}</p></article>)}
          </div>
        </div>
      </section>
      <section className="bg-slate-950 py-14 text-white">
        <div className="container-shell flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div><h2 className="text-2xl font-bold">Take control of your career search.</h2><p className="mt-2 text-sm text-slate-300">Create an account when authentication is available.</p></div>
          <Link to="/register" className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-cyan-500 px-5 font-semibold text-slate-950 hover:bg-cyan-400"><ClipboardCheck size={18} /> Create account</Link>
        </div>
      </section>
      <footer className="border-t border-slate-200 bg-white py-6"><div className="container-shell text-sm text-slate-500">© 2026 CareerTrack AI</div></footer>
    </>
  )
}
