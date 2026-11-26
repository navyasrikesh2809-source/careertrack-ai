import { api } from './api'

export type StatusCount = {
  status: string
  count: number
}

export type MonthlyApplicationTrend = {
  month: string
  applications: number
  interviews: number
  offers: number
}

export type MonthlyActivityTrend = {
  month: string
  applications: number
  resumes: number
  reports: number
  practice_sessions: number
}

export type DashboardStatistics = {
  total_applications: number
  submitted: number
  interviews_scheduled: number
  offers: number
  rejected: number
  success_rate: number
  conversion_rate: number
  status_breakdown: StatusCount[]
  monthly_trends: MonthlyApplicationTrend[]
  activity_trends: MonthlyActivityTrend[]
}

export type DashboardActivity = {
  upcoming_interviews: {
    id: number
    job_title: string
    company_name: string
    interview_at: string
  }[]
  recent_activities: {
    id: number
    type: string
    title: string
    description: string
    occurred_at: string
  }[]
}

export type NotificationItem = {
  id: number
  title: string
  message: string
  type: string
  is_read: boolean
  created_at: string
}

export const NOTIFICATIONS_UPDATED_EVENT = 'careertrack:notifications-updated'

export async function fetchDashboardStatistics() {
  const { data } = await api.get<DashboardStatistics>('/dashboard/statistics')
  return data
}

export async function fetchDashboardActivity() {
  const { data } = await api.get<DashboardActivity>('/dashboard/activity')
  return data
}

export async function fetchNotifications() {
  const { data } = await api.get<{ items: NotificationItem[]; unread_count: number }>('/notifications')
  return data
}

export async function markNotificationRead(id: number) {
  const { data } = await api.patch<NotificationItem>(`/notifications/${id}/read`)
  return data
}

export async function markAllNotificationsRead() {
  const { data } = await api.patch<{ updated_count: number }>('/notifications/read-all')
  return data
}
