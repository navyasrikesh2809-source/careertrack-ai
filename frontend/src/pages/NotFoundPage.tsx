import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 text-center">
      <div>
        <p className="text-sm font-bold uppercase tracking-widest text-indigo-600">404</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Page not found</h1>
        <Link to="/" className="mt-6 inline-block rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white">Return home</Link>
      </div>
    </main>
  )
}
