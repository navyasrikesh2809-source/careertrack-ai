import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button, ErrorState, LoadingState, StateView } from '../../components/Ui'
import { getApiErrorMessage } from '../../services/apiError'
import {
  applicationStatuses,
  fetchApplications,
  type ApplicationList,
  type ApplicationStatus,
} from '../../services/applications'

export function ApplicationsPage() {
  const location = useLocation()
  const notice = (location.state as { notice?: string } | null)?.notice
  const [results, setResults] = useState<ApplicationList | null>(null)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ApplicationStatus | ''>('')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true
    fetchApplications({ page, page_size: 10, search, status, sort_order: sortOrder })
      .then((response) => {
        if (active) {
          setResults(response)
          setError('')
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(getApiErrorMessage(reason, 'Could not load your applications.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, search, status, sortOrder, refreshKey])

  function resetPageAndRefresh() {
    setLoading(true)
    setPage(1)
    setRefreshKey((key) => key + 1)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-sm font-semibold text-indigo-600">Job search</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Applications</h1></div>
        <Link to="/app/applications/new" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white"><Plus size={18} /> Add application</Link>
      </div>
      {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <div role="alert"><ErrorState title="Applications could not be loaded" description={error} /><Button className="mt-3" onClick={resetPageAndRefresh}>Try again</Button></div>}
      <section className="card grid gap-3 p-4 sm:grid-cols-3" aria-label="Application filters">
        <label className="text-sm font-semibold text-slate-700">Search title or company
          <input className="field mt-2" value={search} onChange={(event) => { setLoading(true); setSearch(event.target.value); setPage(1) }} placeholder="Search applications" />
        </label>
        <label className="text-sm font-semibold text-slate-700">Status
          <select className="field mt-2" value={status} onChange={(event) => { setLoading(true); setStatus(event.target.value as ApplicationStatus | ''); setPage(1) }}>
            <option value="">All statuses</option>
            {applicationStatuses.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">Application date
          <select className="field mt-2" value={sortOrder} onChange={(event) => { setLoading(true); setSortOrder(event.target.value as 'asc' | 'desc') }}>
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </label>
      </section>
      {loading ? <LoadingState label="Loading applications..." /> : !error && results && (
        results.items.length === 0
          ? <StateView title={search || status ? 'No matching applications' : 'No applications yet'} description={search || status ? 'Try adjusting your search or filters.' : 'Add your first application to start tracking your job search.'} />
          : <section className="space-y-4">
            <div className="grid gap-3">
              {results.items.map((item) => (
                <Link key={item.id} to={`/app/applications/${item.id}`} className="card block p-5 transition hover:border-indigo-300">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><h2 className="font-bold text-slate-900">{item.job_title}</h2><p className="mt-1 text-sm text-slate-600">{item.company_name}{item.location ? ` · ${item.location}` : ''}</p></div>
                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{item.status}</span>
                  </div>
                  <p className="mt-3 text-xs text-slate-500">Applied {item.application_date ? new Date(item.application_date).toLocaleDateString() : 'date not set'}</p>
                </Link>
              ))}
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-slate-600">{results.total} application{results.total === 1 ? '' : 's'} · Page {results.page} of {Math.max(results.pages, 1)}</p>
              <div className="flex gap-2">
                <Button variant="secondary" disabled={page <= 1} onClick={() => { setLoading(true); setPage((current) => current - 1) }}>Previous</Button>
                <Button variant="secondary" disabled={page >= results.pages} onClick={() => { setLoading(true); setPage((current) => current + 1) }}>Next</Button>
              </div>
            </div>
          </section>
      )}
    </div>
  )
}
