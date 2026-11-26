import { useEffect, useRef, useState } from 'react'
import { Download, FileText, Star, Trash2, Upload } from 'lucide-react'
import { Button, LoadingState, StateView } from '../../components/Ui'
import { getApiErrorMessage } from '../../services/apiError'
import {
  deleteResume,
  downloadResume,
  fetchResume,
  fetchResumes,
  setPrimaryResume,
  uploadResume,
  type ResumeDetail,
  type ResumeSummary,
} from '../../services/resumes'

const MAX_FILE_SIZE = 5 * 1024 * 1024

function formatFileSize(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

export function ResumeManagerPage() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [resumes, setResumes] = useState<ResumeSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<ResumeSummary | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [selectedResume, setSelectedResume] = useState<ResumeDetail | null>(null)
  const [textLoading, setTextLoading] = useState(false)

  async function loadResumes() {
    setLoading(true)
    setError('')
    try {
      setResumes(await fetchResumes())
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Could not load your resumes.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    fetchResumes()
      .then((items) => {
        if (active) setResumes(items)
      })
      .catch((reason: unknown) => {
        if (active) setError(getApiErrorMessage(reason, 'Could not load your resumes.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleUpload(file?: File) {
    if (!file) return
    setError('')
    setNotice('')
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Choose a file with the .pdf extension.')
      return
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('PDF files must be 5 MB or smaller.')
      return
    }
    setUploading(true)
    setProgress(0)
    try {
      await uploadResume(file, setProgress)
      setNotice(`${file.name} uploaded securely.`)
      await loadResumes()
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Could not upload this PDF.'))
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  async function handlePrimary(resume: ResumeSummary) {
    setError('')
    setNotice('')
    try {
      await setPrimaryResume(resume.id)
      setNotice(`${resume.file_name} is now your primary resume.`)
      await loadResumes()
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Could not update your primary resume.'))
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return
    setDeleting(true)
    setError('')
    try {
      await deleteResume(confirmDelete.id)
      setNotice(`${confirmDelete.file_name} was deleted.`)
      setConfirmDelete(null)
      await loadResumes()
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Could not delete this resume.'))
      setConfirmDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  async function showExtractedText(resume: ResumeSummary) {
    setTextLoading(true)
    setError('')
    try {
      setSelectedResume(await fetchResume(resume.id))
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Could not load extracted resume text.'))
    } finally {
      setTextLoading(false)
    }
  }

  async function handleDownload(resume: ResumeSummary) {
    setError('')
    try {
      await downloadResume(resume.id, resume.file_name)
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Could not download this resume.'))
    }
  }

  return (
    <div className="space-y-6">
      <div><p className="text-sm font-semibold text-indigo-600">Documents</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Resumes</h1></div>
      {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <section className="card p-5">
        <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/40">
          <Upload size={24} />
          <span className="mt-3 text-sm font-semibold">{uploading ? `Uploading PDF (${progress}%)` : 'Upload a resume PDF'}</span>
          <span className="mt-1 text-xs">PDF only · maximum 5 MB · stored privately</span>
          <input
            ref={fileInput}
            type="file"
            accept=".pdf,application/pdf"
            className="sr-only"
            disabled={uploading}
            onChange={(event) => void handleUpload(event.target.files?.[0])}
          />
        </label>
        {uploading && <progress className="mt-4 h-2 w-full accent-indigo-600" max={100} value={progress} aria-label="Upload progress" />}
      </section>
      {loading ? <LoadingState label="Loading your resumes..." /> : resumes.length === 0 ? (
        <StateView title="No resumes uploaded" description="Upload a PDF to keep a private copy and use it in resume analysis." />
      ) : (
        <section className="grid gap-4">
          {resumes.map((resume) => (
            <article key={resume.id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <span className="rounded-lg bg-indigo-50 p-2 text-indigo-700"><FileText size={20} /></span>
                <div className="min-w-0">
                  <h2 className="break-all font-semibold text-slate-900">{resume.file_name}</h2>
                  <p className="mt-1 text-xs text-slate-500">{formatFileSize(resume.file_size)} · Uploaded {new Date(resume.created_at).toLocaleDateString()}</p>
                  {resume.is_primary && <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"><Star size={13} fill="currentColor" /> Primary resume</span>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {!resume.is_primary && <Button variant="secondary" onClick={() => void handlePrimary(resume)}>Set primary</Button>}
                <Button variant="secondary" onClick={() => void showExtractedText(resume)} disabled={textLoading}>Extracted text</Button>
                <Button variant="secondary" onClick={() => void handleDownload(resume)}><Download size={16} /> Download</Button>
                <Button variant="danger" onClick={() => setConfirmDelete(resume)} aria-label={`Delete ${resume.file_name}`}><Trash2 size={16} /></Button>
              </div>
            </article>
          ))}
        </section>
      )}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) setConfirmDelete(null) }}>
          <section className="card w-full max-w-md p-6" role="dialog" aria-modal="true" aria-labelledby="delete-resume-title">
            <h2 id="delete-resume-title" className="text-lg font-bold text-slate-950">Delete resume?</h2>
            <p className="mt-2 break-all text-sm text-slate-600">This securely removes {confirmDelete.file_name} and its extracted text.</p>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setConfirmDelete(null)} disabled={deleting}>Cancel</Button>
              <Button variant="danger" onClick={() => void handleDelete()} disabled={deleting}>{deleting ? 'Deleting…' : 'Delete resume'}</Button>
            </div>
          </section>
        </div>
      )}
      {selectedResume && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedResume(null) }}>
          <section className="card flex max-h-[85vh] w-full max-w-3xl flex-col p-6" role="dialog" aria-modal="true" aria-labelledby="resume-text-title">
            <div className="flex items-start justify-between gap-4">
              <div><h2 id="resume-text-title" className="text-lg font-bold text-slate-950">Extracted text</h2><p className="mt-1 break-all text-sm text-slate-500">{selectedResume.file_name}</p></div>
              <Button variant="secondary" onClick={() => setSelectedResume(null)}>Close</Button>
            </div>
            <pre className="mt-5 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-700">{selectedResume.extracted_text || 'No selectable text was found in this PDF.'}</pre>
          </section>
        </div>
      )}
    </div>
  )
}
