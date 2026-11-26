import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { Button } from '../../components/Ui'
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '../../schemas/auth'
import { getApiErrorMessage } from '../../services/apiError'
import { api } from '../../services/api'

type ForgotPasswordResponse = {
  message: string
  development_reset_token?: string
}

export function ForgotPasswordPage() {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [developmentToken, setDevelopmentToken] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  async function submit(values: ForgotPasswordFormValues) {
    setError('')
    setMessage('')
    setDevelopmentToken('')
    setSubmitting(true)
    try {
      const { data } = await api.post<ForgotPasswordResponse>('/auth/forgot-password', values)
      setMessage(data.message)
      setDevelopmentToken(data.development_reset_token ?? '')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not request a password reset.'))
    } finally {
      setSubmitting(false)
    }
  }

  const developmentResetUrl = developmentToken
    ? `/reset-password?token=${encodeURIComponent(developmentToken)}`
    : ''

  return (
    <section className="grid min-h-[calc(100vh-64px)] place-items-center px-4 py-10">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-950">Reset your password</h1>
        <p className="mt-2 text-sm text-slate-500">Enter your account email and we’ll send reset instructions.</p>
        {message && <p className="mt-5 text-sm text-emerald-700" role="status">{message}</p>}
        {error && <p className="mt-5 text-sm text-red-700" role="alert">{error}</p>}
        {developmentResetUrl && (
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="status">
            Development email fallback: <Link className="font-semibold underline" to={developmentResetUrl}>open the one-time reset link</Link>.
          </p>
        )}
        <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-4" noValidate>
          <label className="block text-sm font-semibold text-slate-700" htmlFor="forgot-email">
            Email
            <input id="forgot-email" className="field mt-2" type="email" autoComplete="email" {...register('email')} />
            {errors.email && <span className="mt-1 block text-xs text-red-700">{errors.email.message}</span>}
          </label>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send reset link'}
          </Button>
        </form>
        <Link to="/login" className="mt-6 block text-center text-sm font-semibold text-indigo-600">Back to sign in</Link>
      </div>
    </section>
  )
}
