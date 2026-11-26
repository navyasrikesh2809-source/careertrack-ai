import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '../../components/Ui'

export function ApplicationFormPage() {
  const { id } = useParams()
  return (
    <div className="space-y-6">
      <Link to="/app/applications" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600"><ArrowLeft size={16} /> Back to applications</Link>
      <h1 className="text-2xl font-bold text-slate-950">{id ? 'Edit application' : 'Add application'}</h1>
      <form className="card grid gap-5 p-5 sm:grid-cols-2 sm:p-6" onSubmit={(event) => event.preventDefault()}>
        <label className="text-sm font-semibold text-slate-700">Job title<input className="field mt-2" disabled /></label>
        <label className="text-sm font-semibold text-slate-700">Company name<input className="field mt-2" disabled /></label>
        <label className="text-sm font-semibold text-slate-700">Location<input className="field mt-2" disabled /></label>
        <label className="text-sm font-semibold text-slate-700">Employment type<select className="field mt-2" disabled><option>Available after API setup</option></select></label>
        <label className="text-sm font-semibold text-slate-700">Application date<input className="field mt-2" type="date" disabled /></label>
        <label className="text-sm font-semibold text-slate-700">Status<select className="field mt-2" disabled><option>Available after API setup</option></select></label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Job URL<input className="field mt-2" type="url" disabled /></label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Notes<textarea className="field mt-2 min-h-28" disabled /></label>
        <div className="sm:col-span-2"><p className="mb-3 text-sm text-amber-800">This form is read-only until the backend application service is implemented.</p><Button type="submit" disabled>Save application</Button></div>
      </form>
    </div>
  )
}
