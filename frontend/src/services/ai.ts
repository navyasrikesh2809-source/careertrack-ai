import { api } from './api'

export type ResumeAnalysisContent = {
  extracted_skills: string[]
  technical_skills: string[]
  relevant_experience: string[]
  education_summary: string
  missing_skills: string[]
  improvement_suggestions: string[]
  formatting_feedback: string[]
  suggested_learning_areas: string[]
  provider: string
}

export type AIJobAnalysisContent = {
  verified_requirements: string[]
  ai_skill_gap_suggestions: string[]
  provider: string
}

export type AIReport<TContent = ResumeAnalysisContent | AIJobAnalysisContent> = {
  id: number
  report_type: string
  target_role: string | null
  resume_id: number | null
  job_id: number | null
  content: TContent | null
  feedback: string | null
  created_at: string
}

export async function fetchAIReports<TContent = ResumeAnalysisContent | AIJobAnalysisContent>() {
  const { data } = await api.get<{ items: AIReport<TContent>[] }>('/ai/reports')
  return data.items
}

export async function analyzeResume(input: {
  targetRole: string
  resumeId?: number
  file?: File
}) {
  const formData = new FormData()
  formData.append('target_role', input.targetRole)
  if (input.resumeId) formData.append('resume_id', String(input.resumeId))
  if (input.file) formData.append('file', input.file)
  const { data } = await api.post<AIReport<ResumeAnalysisContent>>('/ai/analyze-resume', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function analyzeJob(input: { jobDescription: string; resumeId?: number }) {
  const formData = new FormData()
  formData.append('job_description', input.jobDescription)
  if (input.resumeId) formData.append('resume_id', String(input.resumeId))
  const { data } = await api.post<AIReport<AIJobAnalysisContent>>('/ai/analyze-job', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}
