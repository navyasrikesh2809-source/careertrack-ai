import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button, ErrorState, LoadingState } from '../../components/Ui'
import { getApiErrorMessage } from '../../services/apiError'
import {
  applicationStatuses,
  createApplication,
  fetchApplication,
  updateApplication,
  type ApplicationPayload,
  type JobApplication,
} from '../../services/applications'
import { applicationSchema, type ApplicationFormValues } from '../../schemas/application'

function localDate(value?: string | null) {
  if (!value) return new Date().toISOString().slice(0, 10)
  return value.slice(0, 10)
}

function localDateTime(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

function nullable(value: string | undefined) {
  return value?.trim() || null
}

export function ApplicationFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const applicationId = id ? Number(id) : null
  const validApplicationId = applicationId !== null && Number.isInteger(applicationId) && applicationId > 0
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const [loading, setLoading] = useState(Boolean(id && validApplicationId))
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(id && !validApplicationId ? 'Application not found.' : '')
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      job_title: '',
      company_name: '',
      job_description: '',
      location: '',
      employment_type: '',
      salary_range: '',
      application_date: today,
      status: 'Wishlist',
      job_url: '',
      notes: '',
      interview_at: '',
    },
  })

  useEffect(() => {
    if (!id) return
    if (!validApplicationId) return

    let active = true
    fetchApplication(applicationId)
      .then((application: JobApplication) => {
        if (!active) return
        reset({
          job_title: application.job_title,
          company_name: application.company_name,
          job_description: application.job_description ?? '',
          location: application.location ?? '',
          employment_type: application.employment_type ?? '',
          salary_range: application.salary_range ?? '',
          application_date: localDate(application.application_date),
          status: application.status,
          job_url: application.job_url ?? '',
          notes: application.notes ?? '',
          interview_at: localDateTime(application.interview_at),
        })
      })
      .catch((error: unknown) => {
        if (active) setFormError(getApiErrorMessage(error, 'Could not load this application.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [applicationId, id, reset, validApplicationId])

  async function submit(values: ApplicationFormValues) {
    setSubmitting(true)
    setFormError('')
    const payload: ApplicationPayload = {
      job_title: values.job_title,
      company_name: values.company_name,
      job_description: nullable(values.job_description),
      location: nullable(values.location),
      employment_type: nullable(values.employment_type),
      salary_range: nullable(values.salary_range),
      application_date: new Date(`${values.application_date}T12:00:00`).toISOString(),
      status: values.status,
      job_url: nullable(values.job_url),
      notes: nullable(values.notes),
      interview_at: values.interview_at ? new Date(values.interview_at).toISOString() : null,
    }
    try {
      const application = applicationId
        ? await updateApplication(applicationId, payload)
        : await createApplication(payload)
      navigate(`/app/applications/${application.id}`, {
        replace: true,
        state: { notice: applicationId ? 'Application updated.' : 'Application created.' },
      })
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Could not save your application.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingState label="Loading application..." />
  if (formError && applicationId) {
    return <div className="space-y-4"><ErrorState title="Application unavailable" description={formError} /><Link to="/app/applications" className="font-semibold text-indigo-700">Back to applications</Link></div>
  }

  return (
    <div className="space-y-6">
      <Link to="/app/applications" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600"><ArrowLeft size={16} /> Back to applications</Link>
      <div><p className="text-sm font-semibold text-indigo-600">Job search</p><h1 className="mt-1 text-2xl font-bold text-slate-950">{applicationId ? 'Edit application' : 'Add application'}</h1></div>
      {formError && <p className="text-sm text-red-700" role="alert">{formError}</p>}
      <form className="card grid gap-5 p-5 sm:grid-cols-2 sm:p-6" onSubmit={handleSubmit(submit)} noValidate>
        <label className="text-sm font-semibold text-slate-700" htmlFor="application-title">Job title
          <input id="application-title" className="field mt-2" {...register('job_title')} />
          {errors.job_title && <span className="mt-1 block text-xs text-red-700">{errors.job_title.message}</span>}
        </label>
        <label className="text-sm font-semibold text-slate-700" htmlFor="application-company">Company name
          <input id="application-company" className="field mt-2" {...register('company_name')} />
          {errors.company_name && <span className="mt-1 block text-xs text-red-700">{errors.company_name.message}</span>}
        </label>
        <label className="text-sm font-semibold text-slate-700" htmlFor="application-location">Location
          <input id="application-location" className="field mt-2" {...register('location')} />
        </label>
        <label className="text-sm font-semibold text-slate-700" htmlFor="application-employment">Employment type
          <input id="application-employment" className="field mt-2" placeholder="Full-time, contract..." {...register('employment_type')} />
        </label>
        <label className="text-sm font-semibold text-slate-700" htmlFor="application-salary">Salary range
          <input id="application-salary" className="field mt-2" placeholder="Optional" {...register('salary_range')} />
        </label>
        <label className="text-sm font-semibold text-slate-700" htmlFor="application-date">Application date
          <input id="application-date" className="field mt-2" type="date" {...register('application_date')} />
          {errors.application_date && <span className="mt-1 block text-xs text-red-700">{errors.application_date.message}</span>}
        </label>
        <label className="text-sm font-semibold text-slate-700" htmlFor="application-status">Status
          <select id="application-status" className="field mt-2" {...register('status')}>
            {applicationStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700" htmlFor="application-interview">Interview date and time
          <input id="application-interview" className="field mt-2" type="datetime-local" {...register('interview_at')} />
        </label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2" htmlFor="application-url">Job URL
          <input id="application-url" className="field mt-2" type="url" {...register('job_url')} />
          {errors.job_url && <span className="mt-1 block text-xs text-red-700">{errors.job_url.message}</span>}
        </label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2" htmlFor="application-description">Job description
          <textarea id="application-description" className="field mt-2 min-h-28" {...register('job_description')} />
        </label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2" htmlFor="application-notes">Notes
          <textarea id="application-notes" className="field mt-2 min-h-28" {...register('notes')} />
        </label>
        <div className="sm:col-span-2"><Button type="submit" disabled={submitting}>{submitting ? 'Saving…' : applicationId ? 'Save changes' : 'Create application'}</Button></div>
      </form>
    </div>
  )
}
