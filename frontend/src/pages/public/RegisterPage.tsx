import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Ui'
import { useAuth } from '../../context/useAuth'
import { getApiErrorMessage } from '../../services/apiError'
import { registerSchema, type RegisterFormValues } from '../../schemas/auth'

export function RegisterPage() {
  const { register: createAccount } = useAuth()
  const navigate = useNavigate()
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  })

  async function submit(values: RegisterFormValues) {
    setFormError('')
    setSubmitting(true)
    try {
      await createAccount(values)
      navigate('/app/dashboard', { replace: true })
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Account creation failed. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="grid min-h-[calc(100vh-64px)] place-items-center px-4 py-10">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-950">Create your account</h1>
        <p className="mt-2 text-sm text-slate-500">Your account and profile are created securely.</p>
        {formError && <p className="mt-5 text-sm text-red-700" role="alert">{formError}</p>}
        <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-4" noValidate>
          <label className="block text-sm font-semibold text-slate-700" htmlFor="register-name">
            Full name
            <input id="register-name" className="field mt-2" autoComplete="name" {...register('fullName')} />
            {errors.fullName && <span className="mt-1 block text-xs text-red-700">{errors.fullName.message}</span>}
          </label>
          <label className="block text-sm font-semibold text-slate-700" htmlFor="register-email">
            Email
            <input id="register-email" className="field mt-2" type="email" autoComplete="email" {...register('email')} />
            {errors.email && <span className="mt-1 block text-xs text-red-700">{errors.email.message}</span>}
          </label>
          <label className="block text-sm font-semibold text-slate-700" htmlFor="register-password">
            Password
            <input id="register-password" className="field mt-2" type="password" autoComplete="new-password" {...register('password')} />
            {errors.password && <span className="mt-1 block text-xs text-red-700">{errors.password.message}</span>}
          </label>
          <label className="block text-sm font-semibold text-slate-700" htmlFor="register-confirm-password">
            Confirm password
            <input id="register-confirm-password" className="field mt-2" type="password" autoComplete="new-password" {...register('confirmPassword')} />
            {errors.confirmPassword && <span className="mt-1 block text-xs text-red-700">{errors.confirmPassword.message}</span>}
          </label>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          Already registered? <Link to="/login" className="font-semibold text-indigo-600">Sign in</Link>
        </p>
      </div>
    </section>
  )
}
