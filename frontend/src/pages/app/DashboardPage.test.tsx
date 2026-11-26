// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { fetchDashboardActivity, fetchDashboardStatistics } from '../../services/dashboard'
import { DashboardPage } from './DashboardPage'

vi.mock('../../services/dashboard', () => ({
  fetchDashboardActivity: vi.fn(),
  fetchDashboardStatistics: vi.fn(),
}))

const statistics = {
  total_applications: 5,
  submitted: 4,
  interviews_scheduled: 2,
  offers: 1,
  rejected: 0,
  success_rate: 25,
  conversion_rate: 50,
  status_breakdown: [{ status: 'Applied', count: 4 }, { status: 'Selected', count: 1 }],
  monthly_trends: [{ month: '2026-11', applications: 5, interviews: 2, offers: 1 }],
  activity_trends: [{ month: '2026-11', applications: 5, resumes: 1, reports: 1, practice_sessions: 2 }],
}

const activity = {
  upcoming_interviews: [{
    id: 7,
    job_title: 'Backend Engineer',
    company_name: 'Northstar',
    interview_at: '2026-12-01T10:00:00Z',
  }],
  recent_activities: [{
    id: 7,
    type: 'application',
    title: 'Application: Backend Engineer',
    description: 'Northstar · Interview',
    occurred_at: '2026-11-25T10:00:00Z',
  }],
}

describe('dashboard rendering', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('renders API-backed metrics, upcoming interviews, and recent activity', async () => {
    vi.mocked(fetchDashboardStatistics).mockResolvedValue(statistics)
    vi.mocked(fetchDashboardActivity).mockResolvedValue(activity)

    render(<MemoryRouter><DashboardPage /></MemoryRouter>)

    expect(await screen.findByText('Dashboard')).toBeTruthy()
    expect(screen.getByText('Total applications')).toBeTruthy()
    expect(screen.getAllByText('Upcoming interviews').length).toBeGreaterThan(0)
    expect(screen.getByText('Offer conversion: 50%')).toBeTruthy()
    expect(screen.getByText('Backend Engineer · Northstar')).toBeTruthy()
    expect(screen.getByText('Application: Backend Engineer')).toBeTruthy()
  })
})
