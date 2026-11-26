import { Search } from 'lucide-react'
import { StateView } from '../../components/Ui'

export function JobAnalyzerPage() {
  return (
    <div className="space-y-6">
      <div><p className="text-sm font-semibold text-indigo-600">Role research</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Job description analyzer</h1></div>
      <div className="card p-5"><label className="text-sm font-semibold text-slate-700">Job description<textarea className="field mt-2 min-h-44" disabled placeholder="Available after the job analysis API is implemented" /></label></div>
      <StateView title="Analysis unavailable" description="This workspace will compare verified job requirements with resume evidence after the backend AI service is configured." icon={Search} />
    </div>
  )
}
