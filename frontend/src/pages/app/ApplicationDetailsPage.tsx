import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, Pencil, Trash2 } from 'lucide-react'
import { Button, ErrorState, LoadingState } from '../../components/Ui'
import { getApiErrorMessage } from '../../services/apiError'
import { deleteApplication, fetchApplication, type JobApplication } from '../../services/applications'

type RouteNotice = { notice?: string }

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleString() : 'Not set'
}

export function ApplicationDetailsPage() {
  const { id } = useParams()
  const applicationId = Number(id)
  const validApplicationId = Number.isInteger(applicationId) && applicationId > 0
  const navigate = useNavigate()
  const location = useLocation()
  const notice = (location.state as RouteNotice | null)?.notice
  const [application, setApplication] = useState<JobApplication | null>(null)
  const [loading, setLoading] = useState(validApplicationId)
  const [error, setError] = useState(validApplicationId ? '' : 'Application not found.')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!validApplicationId) return

    let active = true
    fetchApplication(applicationId)
      .then((result) => {
        if (active) setApplication(result)
      })
      .catch((reason: unknown) => {
        if (active) setError(getApiErrorMessage(reason, 'Could not load this application.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [applicationId, validApplicationId])

  async function removeApplication() {
    setDeleting(true)
    setError('')
    try {
      await deleteApplication(applicationId)
      navigate('/app/applications', { replace: true, state: { notice: 'Application deleted.' } })
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Could not delete this application.'))
      setConfirmDelete(false)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <LoadingState label="Loading application..." />
  if (!application) {
    return <div className="space-y-4"><ErrorState title="Application unavailable" description={error || 'Application not found.'} /><Link to="/app/applications" className="font-semibold text-indigo-700">Back to applications</Link></div>
  }

  const fields: { label: string; value: string | null }[] = [
    { label: 'Location', value: application.location },
    { label: 'Employment type', value: application.employment_type },
    { label: 'Salary range', value: application.salary_range },
    { label: 'Applied on', value: formatDate(application.application_date) },
    { label: 'Interview date', value: formatDate(application.interview_at) },
  ]

  return (
    <div className="space-y-6">
      <Link to="/app/applications" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600"><ArrowLeft size={16} /> Back to applications</Link>
      {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <section className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><p className="text-sm font-semibold text-indigo-600">{application.company_name}</p><h1 className="mt-1 text-2xl font-bold text-slate-950">{application.job_title}</h1></div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-700">{application.status}</span>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map(({ label, value }) => <div key={label}><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt><dd className="mt-1 text-sm text-slate-800">{value || 'Not set'}</dd></div>)}
        </div>
        {application.job_url && <a className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 underline" href={application.job_url} target="_blank" rel="noreferrer">Open job listing <ExternalLink size={15} /></a>}
        {application.job_description && <div className="mt-6 border-t border-slate-100 pt-5"><h2 className="font-semibold text-slate-900">Job description</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{application.job_description}</p></div>}
        {application.notes && <div className="mt-6 border-t border-slate-100 pt-5"><h2 className="font-semibold text-slate-900">Notes</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{application.notes}</p></div>}
        <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
          <Link to={`/app/applications/${application.id}/edit`} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"><Pencil size={16} /> Edit application</Link>
          <Button variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 size={16} /> Delete</Button>
        </div>
      </section>
      {confirmDelete && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmDelete(false) }}>
          <section className="card w-full max-w-md p-6" role="dialog" aria-modal="true" aria-labelledby="delete-application-title">
            <h2 id="delete-application-title" className="text-lg font-bold text-slate-950">Delete this application?</h2>
            <p className="mt-2 text-sm text-slate-600">This permanently removes the application record. This action cannot be undone.</p>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setConfirmDelete(false)} disabled={deleting}>Cancel</Button>
              <Button variant="danger" onClick={removeApplication} disabled={deleting}>{deleting ? 'Deleting…' : 'Delete application'}</Button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
