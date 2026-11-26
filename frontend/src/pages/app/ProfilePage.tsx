import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { Button, LoadingState } from '../../components/Ui'
import { getApiErrorMessage } from '../../services/apiError'
import { api } from '../../services/api'
import { profileSchema, type ProfileFormValues } from '../../schemas/profile'

type ProfileData = {
  email: string
} & { [Field in keyof ProfileFormValues]: string | null }

const emptyProfile: ProfileFormValues = {
  full_name: '',
  headline: '',
  location: '',
  phone: '',
  target_role: '',
  experience_level: '',
  linkedin_url: '',
  portfolio_url: '',
  github_url: '',
  bio: '',
}

function toFormValues(profile: ProfileData): ProfileFormValues {
  return {
    full_name: profile.full_name ?? '',
    headline: profile.headline ?? '',
    location: profile.location ?? '',
    phone: profile.phone ?? '',
    target_role: profile.target_role ?? '',
    experience_level: profile.experience_level ?? '',
    linkedin_url: profile.linkedin_url ?? '',
    portfolio_url: profile.portfolio_url ?? '',
    github_url: profile.github_url ?? '',
    bio: profile.bio ?? '',
  }
}

export function ProfilePage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: emptyProfile,
  })

  useEffect(() => {
    let active = true
    api
      .get<ProfileData>('/profile')
      .then(({ data }) => {
        if (!active) return
        setEmail(data.email)
        reset(toFormValues(data))
      })
      .catch((error: unknown) => {
        if (active) setFormError(getApiErrorMessage(error, 'Could not load your profile.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [reset])

  async function submit(values: ProfileFormValues) {
    setSubmitting(true)
    setMessage('')
    setFormError('')
    try {
      const { data } = await api.put<ProfileData>('/profile', values)
      setEmail(data.email)
      reset(toFormValues(data))
      setMessage('Your profile has been saved.')
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Could not save your profile.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingState label="Loading your profile..." />

  const fields: { name: keyof ProfileFormValues; label: string; type?: string }[] = [
    { name: 'full_name', label: 'Full name' },
    { name: 'headline', label: 'Professional headline' },
    { name: 'location', label: 'Location' },
    { name: 'phone', label: 'Phone' },
    { name: 'target_role', label: 'Target role' },
    { name: 'experience_level', label: 'Experience level' },
    { name: 'linkedin_url', label: 'LinkedIn URL', type: 'url' },
    { name: 'portfolio_url', label: 'Portfolio URL', type: 'url' },
    { name: 'github_url', label: 'GitHub URL', type: 'url' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-indigo-600">Account</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950">Profile</h1>
      </div>
      <form className="card space-y-5 p-6" onSubmit={handleSubmit(submit)} noValidate>
        <div>
          <label className="block text-sm font-semibold text-slate-700" htmlFor="profile-email">Account email</label>
          <input id="profile-email" className="field mt-2" value={email} readOnly aria-describedby="email-help" />
          <p id="email-help" className="mt-1 text-xs text-slate-500">
            Email changes are managed from <Link to="/app/settings" className="text-indigo-600 underline">account settings</Link>.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(({ name, label, type = 'text' }) => (
            <label key={name} className="block text-sm font-semibold text-slate-700" htmlFor={`profile-${name}`}>
              {label}
              <input id={`profile-${name}`} className="field mt-2" type={type} {...register(name)} />
              {errors[name] && <span className="mt-1 block text-xs text-red-700">{errors[name]?.message}</span>}
            </label>
          ))}
        </div>
        <label className="block text-sm font-semibold text-slate-700" htmlFor="profile-bio">
          About
          <textarea id="profile-bio" className="field mt-2 min-h-32" {...register('bio')} />
          {errors.bio && <span className="mt-1 block text-xs text-red-700">{errors.bio.message}</span>}
        </label>
        {message && <p className="text-sm text-emerald-700" role="status">{message}</p>}
        {formError && <p className="text-sm text-red-700" role="alert">{formError}</p>}
        <Button type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save profile'}</Button>
      </form>
    </div>
  )
}
