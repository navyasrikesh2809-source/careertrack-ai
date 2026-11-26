import { ErrorState } from '../../components/Ui'

export function DashboardPage() {
  return (
    <div className="space-y-6">
      <div><p className="text-sm font-semibold text-indigo-600">Career overview</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Dashboard</h1></div>
      <ErrorState title="Dashboard data unavailable" description="Statistics cannot be calculated yet because the PostgreSQL dashboard API has not been implemented." />
    </div>
  )
}
