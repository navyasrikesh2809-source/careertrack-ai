import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { BrainCircuit, FileText } from 'lucide-react'
import { Button, ErrorState, LoadingState, StateView } from '../../components/Ui'
import { getApiErrorMessage } from '../../services/apiError'
import { analyzeResume, fetchAIReports, type AIReport, type ResumeAnalysisContent } from '../../services/ai'
import { fetchResumes, type ResumeSummary } from '../../services/resumes'

const analysisFormSchema = z.object({
  target_role: z.string().trim().min(1, 'Enter a target role.').max(200),
})

type AnalysisFormValues = z.infer<typeof analysisFormSchema>
type SourceMode = 'saved' | 'inline'

const feedbackSections = [
  { key: 'extracted_skills', label: 'Skills found' },
  { key: 'technical_skills', label: 'Technical skills' },
  { key: 'relevant_experience', label: 'Relevant experience' },
  { key: 'missing_skills', label: 'Potential skill gaps' },
  { key: 'improvement_suggestions', label: 'Improvement suggestions' },
  { key: 'formatting_feedback', label: 'Formatting feedback' },
  { key: 'suggested_learning_areas', label: 'Suggested learning areas' },
] as const

export function ResumeAnalyzerPage() {
  const [resumes, setResumes] = useState<ResumeSummary[]>([])
  const [reports, setReports] = useState<AIReport<ResumeAnalysisContent>[]>([])
  const [selectedReport, setSelectedReport] = useState<AIReport<ResumeAnalysisContent> | null>(null)
  const [sourceMode, setSourceMode] = useState<SourceMode>('saved')
  const [resumeId, setResumeId] = useState('')
  const [inlineFile, setInlineFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AnalysisFormValues>({
    resolver: zodResolver(analysisFormSchema),
    defaultValues: { target_role: '' },
  })

  useEffect(() => {
    let active = true
    Promise.all([fetchResumes(), fetchAIReports<ResumeAnalysisContent>()])
      .then(([resumeItems, reportItems]) => {
        if (!active) return
        setResumes(resumeItems)
        const resumeReports = reportItems.filter((report) => report.report_type === 'resume_analysis')
        setReports(resumeReports)
        setSelectedReport(resumeReports[0] ?? null)
        if (resumeItems.length) setResumeId(String(resumeItems.find((resume) => resume.is_primary)?.id ?? resumeItems[0].id))
      })
      .catch((reason: unknown) => {
        if (active) setError(getApiErrorMessage(reason, 'Could not load resumes and analysis reports.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function submit(values: AnalysisFormValues) {
    setError('')
    setNotice('')
    if (sourceMode === 'saved' && !resumeId) {
      setError('Select a resume, or choose to upload a PDF for this analysis.')
      return
    }
    if (sourceMode === 'inline' && !inlineFile) {
      setError('Choose a PDF to analyze.')
      return
    }
    setSubmitting(true)
    try {
      const report = await analyzeResume({
        targetRole: values.target_role,
        resumeId: sourceMode === 'saved' ? Number(resumeId) : undefined,
        file: sourceMode === 'inline' ? inlineFile ?? undefined : undefined,
      })
      setSelectedReport(report)
      setReports((current) => [report, ...current])
      setNotice('Resume analysis completed and saved to your report history.')
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Resume analysis failed.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingState label="Loading resume analyzer..." />

  return (
    <div className="space-y-6">
      <div><p className="text-sm font-semibold text-indigo-600">AI workspace</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Resume analyzer</h1></div>
      {error && <div role="alert"><ErrorState title="Resume analysis unavailable" description={error} /></div>}
      {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      <form className="card grid gap-5 p-5 sm:grid-cols-2 sm:p-6" onSubmit={handleSubmit(submit)} noValidate>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2" htmlFor="analysis-role">Target role
          <input id="analysis-role" className="field mt-2" placeholder="e.g. Backend Engineer" {...register('target_role')} />
          {errors.target_role && <span className="mt-1 block text-xs text-red-700">{errors.target_role.message}</span>}
        </label>
        <fieldset className="sm:col-span-2">
          <legend className="text-sm font-semibold text-slate-700">Resume to analyze</legend>
          <div className="mt-3 flex flex-wrap gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-700"><input type="radio" name="resume-source" checked={sourceMode === 'saved'} onChange={() => setSourceMode('saved')} /> Choose a saved resume</label>
            <label className="flex items-center gap-2 text-sm text-slate-700"><input type="radio" name="resume-source" checked={sourceMode === 'inline'} onChange={() => setSourceMode('inline')} /> Upload PDF for this analysis</label>
          </div>
        </fieldset>
        {sourceMode === 'saved' ? (
          <label className="text-sm font-semibold text-slate-700 sm:col-span-2" htmlFor="analysis-resume">Saved resume
            <select id="analysis-resume" className="field mt-2" value={resumeId} onChange={(event) => setResumeId(event.target.value)} disabled={resumes.length === 0}>
              {resumes.length === 0 ? <option value="">No saved resumes available</option> : resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.file_name}{resume.is_primary ? ' (primary)' : ''}</option>)}
            </select>
            {resumes.length === 0 && <span className="mt-1 block text-xs text-slate-500">Upload one on the <a href="/app/resumes" className="text-indigo-700 underline">Resumes page</a> or use inline upload.</span>}
          </label>
        ) : (
          <label className="text-sm font-semibold text-slate-700 sm:col-span-2" htmlFor="analysis-file">PDF file (maximum 5 MB)
            <input id="analysis-file" className="field mt-2" type="file" accept=".pdf,application/pdf" onChange={(event) => setInlineFile(event.target.files?.[0] ?? null)} />
          </label>
        )}
        <div className="sm:col-span-2"><Button type="submit" disabled={submitting}><BrainCircuit size={17} /> {submitting ? 'Analyzing…' : 'Analyze resume'}</Button></div>
      </form>

      {reports.length > 0 && (
        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="space-y-5">
            {selectedReport?.content ? (
              <>
                <div className="card border-indigo-100 bg-indigo-50/70 p-4">
                  <p className="text-sm font-semibold text-indigo-950">Advisory feedback only</p>
                  <p className="mt-1 text-sm leading-6 text-indigo-900">{selectedReport.feedback}</p>
                  {selectedReport.content.provider === 'development_mock' && <p className="mt-2 text-xs font-semibold text-amber-800">Development mock — not generated by a live AI model.</p>}
                </div>
                <section className="card p-5">
                  <h2 className="text-lg font-bold text-slate-950">Education summary</h2>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{selectedReport.content.education_summary}</p>
                </section>
                <div className="grid gap-4 md:grid-cols-2">
                  {feedbackSections.map(({ key, label }) => (
                    <section key={key} className="card p-5">
                      <h2 className="font-bold text-slate-900">{label}</h2>
                      {selectedReport.content?.[key].length ? (
                        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
                          {selectedReport.content[key].map((item, index) => <li key={`${key}-${index}`}>{item}</li>)}
                        </ul>
                      ) : <p className="mt-2 text-sm text-slate-500">No items identified.</p>}
                    </section>
                  ))}
                </div>
              </>
            ) : <StateView title="Report content unavailable" description="This report does not include structured analysis content." icon={FileText} />}
          </div>
          <aside className="card h-fit p-5">
            <h2 className="font-bold text-slate-950">Report history</h2>
            <ul className="mt-3 space-y-2">
              {reports.map((report) => (
                <li key={report.id}>
                  <button type="button" onClick={() => setSelectedReport(report)} className={`w-full rounded-lg border p-3 text-left ${selectedReport?.id === report.id ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                    <span className="block text-sm font-semibold text-slate-800">{report.target_role || 'Resume report'}</span>
                    <span className="mt-1 block text-xs text-slate-500">{new Date(report.created_at).toLocaleString()}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </section>
      )}
      {!reports.length && <StateView title="No analysis reports yet" description="Choose a saved resume or upload a PDF and enter your target role to create the first report." icon={FileText} />}
    </div>
  )
}
