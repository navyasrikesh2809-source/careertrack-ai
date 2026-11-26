import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/Ui'

export function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false)
  function submit(event: FormEvent) { event.preventDefault(); setSubmitted(true) }
  return (
    <section className="grid min-h-[calc(100vh-64px)] place-items-center px-4 py-10">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-950">Reset your password</h1>
        <p className="mt-2 text-sm text-slate-500">Enter your account email. Password reset will become available after the backend auth module is implemented.</p>
        {submitted && <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">No reset email was sent. Authentication is not connected yet.</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-semibold text-slate-700">Email<input className="field mt-2" type="email" autoComplete="email" required /></label>
          <Button type="submit" className="w-full">Send reset link</Button>
        </form>
        <Link to="/login" className="mt-6 block text-center text-sm font-semibold text-indigo-600">Back to sign in</Link>
      </div>
    </section>
  )
}
