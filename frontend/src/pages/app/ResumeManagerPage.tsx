import { Upload } from 'lucide-react'
import { StateView } from '../../components/Ui'

export function ResumeManagerPage() {
  return (
    <div className="space-y-6">
      <div><p className="text-sm font-semibold text-indigo-600">Documents</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Resumes</h1></div>
      <div className="card p-5"><label className="flex min-h-36 cursor-not-allowed flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 text-slate-500"><Upload size={24} /><span className="mt-3 text-sm font-semibold">Secure resume upload unavailable</span><span className="mt-1 text-xs">PDF validation and storage will be added in Milestone 7.</span><input type="file" accept=".pdf,application/pdf" className="sr-only" disabled /></label></div>
      <StateView title="No resumes uploaded" description="Uploaded PDF metadata and primary-resume controls will appear here after secure storage is implemented." />
    </div>
  )
}
