import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '../../components/Ui'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const location = useLocation()
  const redirectNote = location.state && typeof location.state === 'object' && 'from' in location.state

  function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <section className="grid min-h-[calc(100vh-64px)] place-items-center px-4 py-10">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-950">Welcome back</h1>
        <p className="mt-2 text-sm text-slate-500">{redirectNote ? 'Sign in to access the protected workspace.' : 'Sign in to your CareerTrack AI workspace.'}</p>
        {submitted && <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">Authentication is not connected yet. No credentials were sent.</div>}
        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          <label className="block text-sm font-semibold text-slate-700">Email<input className="field mt-2" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label className="block text-sm font-semibold text-slate-700">Password<input className="field mt-2" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          <div className="text-right"><Link to="/forgot-password" className="text-sm font-semibold text-indigo-600">Forgot password?</Link></div>
          <Button type="submit" className="w-full">Sign in</Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">New to CareerTrack? <Link to="/register" className="font-semibold text-indigo-600">Create account</Link></p>
      </div>
    </section>
  )
}
