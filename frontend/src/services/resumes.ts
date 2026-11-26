import { api } from './api'

export type ResumeSummary = {
  id: number
  file_name: string
  file_size: number
  is_primary: boolean
  created_at: string
}

export type ResumeDetail = ResumeSummary & {
  extracted_text: string | null
}

export async function fetchResumes() {
  const { data } = await api.get<{ items: ResumeSummary[] }>('/resumes')
  return data.items
}

export async function uploadResume(file: File, onProgress: (progress: number) => void) {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post<ResumeDetail>('/resumes', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (event) => {
      if (event.total) onProgress(Math.round((event.loaded / event.total) * 100))
    },
  })
  return data
}

export async function fetchResume(id: number) {
  const { data } = await api.get<ResumeDetail>(`/resumes/${id}`)
  return data
}

export async function setPrimaryResume(id: number) {
  const { data } = await api.patch<ResumeSummary>(`/resumes/${id}/primary`)
  return data
}

export async function deleteResume(id: number) {
  await api.delete(`/resumes/${id}`)
}

export async function downloadResume(id: number, fileName: string) {
  const { data } = await api.get<Blob>(`/resumes/${id}/download`, { responseType: 'blob' })
  const objectUrl = URL.createObjectURL(data)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = fileName
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}
