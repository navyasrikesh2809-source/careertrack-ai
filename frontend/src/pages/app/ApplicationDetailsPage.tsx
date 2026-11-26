import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ErrorState } from '../../components/Ui'

export function ApplicationDetailsPage() {
  const { id } = useParams()
  return (
    <div className="space-y-6">
      <Link to="/app/applications" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600"><ArrowLeft size={16} /> Back to applications</Link>
      <h1 className="text-2xl font-bold text-slate-950">Application {id}</h1>
      <ErrorState title="Application details unavailable" description="The record cannot be shown because application retrieval has not been connected to the backend." />
    </div>
  )
}
