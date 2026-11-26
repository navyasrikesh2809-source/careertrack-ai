import { api } from './api'

export const applicationStatuses = [
  'Wishlist',
  'Applied',
  'Assessment',
  'Interview',
  'Selected',
  'Rejected',
  'Withdrawn',
] as const

export type ApplicationStatus = (typeof applicationStatuses)[number]

export type JobApplication = {
  id: number
  job_id: number | null
  job_title: string
  company_name: string
  job_description: string | null
  location: string | null
  employment_type: string | null
  salary_range: string | null
  application_date: string | null
  status: ApplicationStatus
  job_url: string | null
  notes: string | null
  interview_at: string | null
  created_at: string
  updated_at: string
}

export type ApplicationList = {
  items: JobApplication[]
  total: number
  page: number
  page_size: number
  pages: number
}

export type ApplicationPayload = {
  job_title: string
  company_name: string
  job_description: string | null
  location: string | null
  employment_type: string | null
  salary_range: string | null
  application_date: string
  status: ApplicationStatus
  job_url: string | null
  notes: string | null
  interview_at: string | null
}

export async function fetchApplications(params: {
  page: number
  page_size: number
  search?: string
  status?: ApplicationStatus | ''
  sort_order: 'asc' | 'desc'
}) {
  const { data } = await api.get<ApplicationList>('/applications', {
    params: { ...params, status: params.status || undefined, search: params.search || undefined },
  })
  return data
}

export async function fetchApplication(id: number) {
  const { data } = await api.get<JobApplication>(`/applications/${id}`)
  return data
}

export async function createApplication(payload: ApplicationPayload) {
  const { data } = await api.post<JobApplication>('/applications', payload)
  return data
}

export async function updateApplication(id: number, payload: ApplicationPayload) {
  const { data } = await api.put<JobApplication>(`/applications/${id}`, payload)
  return data
}

export async function deleteApplication(id: number) {
  await api.delete(`/applications/${id}`)
}
