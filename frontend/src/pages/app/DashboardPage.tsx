import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, CalendarClock, CircleCheck, Send, TrendingUp } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ErrorState, LoadingState, StateView } from '../../components/Ui'
import { getApiErrorMessage } from '../../services/apiError'
import {
  fetchDashboardActivity,
  fetchDashboardStatistics,
  type DashboardActivity,
  type DashboardStatistics,
} from '../../services/dashboard'

function monthLabel(value: string) {
  return new Date(`${value}-01T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    year: '2-digit',
  })
}

export function DashboardPage() {
  const [statistics, setStatistics] = useState<DashboardStatistics | null>(null)
  const [activity, setActivity] = useState<DashboardActivity | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    let active = true
    const preference = window.matchMedia?.('(prefers-color-scheme: dark)')
    const updateTheme = () => setDarkMode(preference?.matches ?? false)
    if (preference) {
      updateTheme()
      preference.addEventListener('change', updateTheme)
    }
    Promise.all([fetchDashboardStatistics(), fetchDashboardActivity()])
      .then(([stats, dashboardActivity]) => {
        if (!active) return
        setStatistics(stats)
        setActivity(dashboardActivity)
      })
      .catch((reason: unknown) => {
        if (active) setError(getApiErrorMessage(reason, 'Could not load dashboard analytics.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      preference?.removeEventListener('change', updateTheme)
    }
  }, [])

  if (loading) return <LoadingState label="Loading your career dashboard..." />
  if (!statistics || !activity) {
    return <ErrorState title="Dashboard data unavailable" description={error || 'Analytics could not be loaded.'} />
  }

  const axisColor = darkMode ? '#cbd5e1' : '#475569'
  const gridColor = darkMode ? '#334155' : '#e2e8f0'
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
    border: `1px solid ${gridColor}`,
    borderRadius: 10,
    color: darkMode ? '#f8fafc' : '#0f172a',
  }
  const cards = [
    { label: 'Total applications', value: statistics.total_applications, icon: Activity },
    { label: 'Submitted', value: statistics.submitted, icon: Send },
    { label: 'Upcoming interviews', value: statistics.interviews_scheduled, icon: CalendarClock },
    { label: 'Offers', value: statistics.offers, icon: CircleCheck },
    { label: 'Success rate', value: `${statistics.success_rate}%`, icon: TrendingUp },
  ]

  return (
    <div className="space-y-6">
      <div><p className="text-sm font-semibold text-indigo-600">Career overview</p><h1 className="mt-1 text-2xl font-bold text-slate-950 dark:text-slate-50">Dashboard</h1></div>
      {error && <div role="alert"><ErrorState title="Some dashboard data is unavailable" description={error} /></div>}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Career statistics">
        {cards.map(({ label, value, icon: Icon }) => (
          <article key={label} className="card p-5">
            <div className="flex items-center justify-between gap-3"><p className="text-sm font-medium text-slate-500">{label}</p><Icon size={19} className="text-indigo-600" /></div>
            <p className="mt-3 text-3xl font-bold text-slate-950 dark:text-slate-50">{value}</p>
            {label === 'Success rate' && <p className="mt-2 text-xs text-slate-500">Offers / submitted applications</p>}
          </article>
        ))}
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-bold text-slate-950 dark:text-slate-50">Application progress</h2><p className="mt-1 text-sm text-slate-500">Monthly submissions, interview-stage applications, and offers</p></div><p className="text-xs text-slate-500">Offer conversion: {statistics.conversion_rate}%</p></div>
          <div className="mt-4 h-72" role="img" aria-label="Monthly application and offer trends">
            {statistics.monthly_trends.every((item) => item.applications === 0) ? (
              <StateView title="No monthly application data" description="Your application trends will appear after you add applications." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={statistics.monthly_trends} margin={{ top: 12, right: 12, left: -20, bottom: 4 }}>
                  <CartesianGrid stroke={gridColor} strokeDasharray="4 4" />
                  <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fill: axisColor, fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 12 }} />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(label) => monthLabel(String(label))} />
                  <Legend />
                  <Line type="monotone" dataKey="applications" name="Applications" stroke="#6366f1" strokeWidth={3} activeDot={{ r: 6 }} />
                  <Line type="monotone" dataKey="interviews" name="Interview stage" stroke="#0ea5e9" strokeWidth={2} />
                  <Line type="monotone" dataKey="offers" name="Offers" stroke="#10b981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
        <section className="card p-5">
          <h2 className="font-bold text-slate-950 dark:text-slate-50">Status breakdown</h2>
          <p className="mt-1 text-sm text-slate-500">Applications grouped by their current status</p>
          <div className="mt-4 h-72" role="img" aria-label="Application status breakdown chart">
            {statistics.total_applications === 0 ? (
              <StateView title="No applications yet" description="Add an application to see the status breakdown." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statistics.status_breakdown} margin={{ top: 12, right: 12, left: -20, bottom: 4 }}>
                  <CartesianGrid stroke={gridColor} strokeDasharray="4 4" vertical={false} />
                  <XAxis dataKey="status" tick={{ fill: axisColor, fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={56} />
                  <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 12 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Applications" fill="#6366f1" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>
      <section className="card p-5">
        <h2 className="font-bold text-slate-950 dark:text-slate-50">Activity trends</h2>
        <p className="mt-1 text-sm text-slate-500">Database records created per month</p>
        <div className="mt-4 h-64" role="img" aria-label="Monthly activity trends">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statistics.activity_trends} margin={{ top: 12, right: 12, left: -20, bottom: 4 }}>
              <CartesianGrid stroke={gridColor} strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fill: axisColor, fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 12 }} />
              <Tooltip contentStyle={tooltipStyle} labelFormatter={(label) => monthLabel(String(label))} />
              <Legend />
              <Bar dataKey="applications" name="Applications" stackId="a" fill="#6366f1" />
              <Bar dataKey="resumes" name="Resumes" stackId="a" fill="#0ea5e9" />
              <Bar dataKey="reports" name="AI reports" stackId="a" fill="#f59e0b" />
              <Bar dataKey="practice_sessions" name="Practice sessions" stackId="a" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-bold text-slate-950 dark:text-slate-50">Upcoming interviews</h2>
          {activity.upcoming_interviews.length ? <ul className="mt-3 divide-y divide-slate-100">{activity.upcoming_interviews.map((interview) => <li key={interview.id} className="py-3"><Link to={`/app/applications/${interview.id}`} className="font-semibold text-indigo-700 hover:underline">{interview.job_title} · {interview.company_name}</Link><p className="mt-1 text-sm text-slate-500">{new Date(interview.interview_at).toLocaleString()}</p></li>)}</ul> : <p className="mt-3 text-sm text-slate-500">No upcoming interviews scheduled.</p>}
        </section>
        <section className="card p-5">
          <h2 className="font-bold text-slate-950 dark:text-slate-50">Recent activity</h2>
          {activity.recent_activities.length ? <ul className="mt-3 space-y-3">{activity.recent_activities.map((item, index) => <li key={`${item.type}-${item.id}-${index}`} className="border-l-2 border-indigo-200 pl-3"><p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{item.title}</p><p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{item.description}</p><p className="mt-1 text-xs text-slate-500">{new Date(item.occurred_at).toLocaleString()}</p></li>)}</ul> : <p className="mt-3 text-sm text-slate-500">New applications, reports, and practice sessions will appear here.</p>}
        </section>
      </div>
    </div>
  )
}
