import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../../components/Ui'
import { resetPasswordSchema, type ResetPasswordFormValues } from '../../schemas/auth'
import { getApiErrorMessage } from '../../services/apiError'
import { api } from '../../services/api'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token') ?? ''
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  async function submit(values: ResetPasswordFormValues) {
    setError('')
    setSubmitting(true)
    try {
      await api.post('/auth/reset-password', {
        token,
        password: values.password,
        confirm_password: values.confirmPassword,
      })
      navigate('/login', { replace: true, state: { notice: 'Password reset. Sign in with your new password.' } })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Password reset failed. Request a new reset link.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="grid min-h-[calc(100vh-64px)] place-items-center px-4 py-10">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-950">Choose a new password</h1>
        {!token && <p className="mt-4 text-sm text-red-700" role="alert">This reset link is missing its token.</p>}
        {error && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
        <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-4" noValidate>
          <label className="block text-sm font-semibold text-slate-700" htmlFor="reset-password">
            New password
            <input id="reset-password" className="field mt-2" type="password" autoComplete="new-password" {...register('password')} />
            {errors.password && <span className="mt-1 block text-xs text-red-700">{errors.password.message}</span>}
          </label>
          <label className="block text-sm font-semibold text-slate-700" htmlFor="reset-confirm-password">
            Confirm new password
            <input id="reset-confirm-password" className="field mt-2" type="password" autoComplete="new-password" {...register('confirmPassword')} />
            {errors.confirmPassword && <span className="mt-1 block text-xs text-red-700">{errors.confirmPassword.message}</span>}
          </label>
          <Button type="submit" className="w-full" disabled={submitting || !token}>
            {submitting ? 'Updating password…' : 'Update password'}
          </Button>
        </form>
        <Link to="/login" className="mt-6 block text-center text-sm font-semibold text-indigo-600">Back to sign in</Link>
      </div>
    </section>
  )
}
