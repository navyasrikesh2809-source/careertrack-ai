import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Ui'
import { useAuth } from '../../context/useAuth'
import { getApiErrorMessage } from '../../services/apiError'
import { loginSchema, type LoginFormValues } from '../../schemas/auth'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const from = (location.state as { from?: unknown } | null)?.from
  const notice = (location.state as { notice?: unknown } | null)?.notice
  const redirectTo =
    typeof from === 'string' && from.startsWith('/') && !from.startsWith('//')
      ? from
      : '/app/dashboard'
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  async function submit(values: LoginFormValues) {
    setFormError('')
    setSubmitting(true)
    try {
      await login(values)
      navigate(redirectTo, { replace: true })
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Sign in failed. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="grid min-h-[calc(100vh-64px)] place-items-center px-4 py-10">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-950">Welcome back</h1>
        <p className="mt-2 text-sm text-slate-500">
          Sign in to your CareerTrack AI workspace.
        </p>
        {typeof notice === 'string' && <p className="mt-4 text-sm text-emerald-700" role="status">{notice}</p>}
        {formError && <p className="mt-5 text-sm text-red-700" role="alert">{formError}</p>}
        <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-4" noValidate>
          <label className="block text-sm font-semibold text-slate-700" htmlFor="login-email">
            Email
            <input id="login-email" className="field mt-2" type="email" autoComplete="email" {...register('email')} />
            {errors.email && <span className="mt-1 block text-xs text-red-700">{errors.email.message}</span>}
          </label>
          <label className="block text-sm font-semibold text-slate-700" htmlFor="login-password">
            Password
            <input id="login-password" className="field mt-2" type="password" autoComplete="current-password" {...register('password')} />
            {errors.password && <span className="mt-1 block text-xs text-red-700">{errors.password.message}</span>}
          </label>
          <div className="text-right">
            <Link to="/forgot-password" className="text-sm font-semibold text-indigo-600">Forgot password?</Link>
          </div>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          New to CareerTrack? <Link to="/register" className="font-semibold text-indigo-600">Create account</Link>
        </p>
      </div>
    </section>
  )
}
