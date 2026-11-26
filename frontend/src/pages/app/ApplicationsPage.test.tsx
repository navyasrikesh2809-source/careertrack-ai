// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { fetchApplications } from '../../services/applications'
import { ApplicationsPage } from './ApplicationsPage'

vi.mock('../../services/applications', () => ({
  applicationStatuses: ['Wishlist', 'Applied', 'Interview'],
  fetchApplications: vi.fn(),
}))

describe('applications page API states', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('renders the empty state returned by the authenticated applications API', async () => {
    vi.mocked(fetchApplications).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      page_size: 10,
      pages: 0,
    })

    render(<MemoryRouter><ApplicationsPage /></MemoryRouter>)

    expect(await screen.findByText('No applications yet')).toBeTruthy()
    expect(screen.getByRole('link', { name: /Add application/ })).toBeTruthy()
  })

  it('surfaces API errors instead of showing an empty success state', async () => {
    vi.mocked(fetchApplications).mockRejectedValue(new Error('Network unavailable'))

    render(<MemoryRouter><ApplicationsPage /></MemoryRouter>)

    expect(await screen.findByText('Could not load your applications.')).toBeTruthy()
    expect(screen.queryByText('No applications yet')).toBeNull()
  })
})
