import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { StateView } from '../../components/Ui'

export function ApplicationsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4"><div><p className="text-sm font-semibold text-indigo-600">Job search</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Applications</h1></div><Link to="/app/applications/new" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white"><Plus size={18} /> Add application</Link></div>
      <StateView title="No applications loaded" description="Create an application after the application API is implemented. This screen does not contain example or seeded records." />
    </div>
  )
}
