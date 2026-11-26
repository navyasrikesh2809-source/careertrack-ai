import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Ui'
import { useAuth } from '../../context/useAuth'

export function SettingsPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function signOut() {
    setError('')
    setSubmitting(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      navigate('/login', {
        replace: true,
        state: { notice: 'Your local session was cleared, but the server could not confirm logout.' },
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-indigo-600">Preferences</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950">Account settings</h1>
      </div>
      <section className="card space-y-5 p-6" aria-labelledby="account-heading">
        <div>
          <h2 id="account-heading" className="font-semibold text-slate-900">Account</h2>
          <p className="mt-1 text-sm text-slate-500">Signed in as {user?.email}</p>
          <p className="mt-1 text-sm text-slate-500">
            Account status: {user?.is_active ? 'Active' : 'Inactive'} · Email {user?.is_verified ? 'verified' : 'not verified'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link className="inline-flex min-h-11 items-center rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50" to="/forgot-password">
            Reset password
          </Link>
          <Button type="button" variant="secondary" onClick={signOut} disabled={submitting}>
            {submitting ? 'Signing out…' : 'Sign out'}
          </Button>
        </div>
        {error && <p className="text-sm text-amber-800" role="status">{error}</p>}
      </section>
    </div>
  )
}
