import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/Ui'

export function RegisterPage() {
  const [submitted, setSubmitted] = useState(false)
  function submit(event: FormEvent) { event.preventDefault(); setSubmitted(true) }
  return (
    <section className="grid min-h-[calc(100vh-64px)] place-items-center px-4 py-10">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-950">Create your account</h1>
        <p className="mt-2 text-sm text-slate-500">Registration will connect to the secure backend in Milestone 5.</p>
        {submitted && <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">No account was created. Authentication is not connected yet.</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-semibold text-slate-700">Full name<input className="field mt-2" name="name" autoComplete="name" required /></label>
          <label className="block text-sm font-semibold text-slate-700">Email<input className="field mt-2" name="email" type="email" autoComplete="email" required /></label>
          <label className="block text-sm font-semibold text-slate-700">Password<input className="field mt-2" name="password" type="password" autoComplete="new-password" minLength={12} required /></label>
          <Button type="submit" className="w-full">Create account</Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">Already registered? <Link to="/login" className="font-semibold text-indigo-600">Sign in</Link></p>
      </div>
    </section>
  )
}
