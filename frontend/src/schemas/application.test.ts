import { describe, expect, it } from 'vitest'
import { applicationSchema } from './application'

const validApplication = {
  job_title: 'Backend Engineer',
  company_name: 'Northstar',
  job_description: '',
  location: 'Remote',
  employment_type: 'Full-time',
  salary_range: '',
  application_date: '2026-03-15',
  status: 'Wishlist',
  job_url: 'https://example.com/jobs/123',
  notes: '',
  interview_at: '',
}

describe('application form validation', () => {
  it('accepts a complete application with an optional blank URL', () => {
    expect(applicationSchema.safeParse({ ...validApplication, job_url: '' }).success).toBe(true)
  })

  it('requires a title and company and validates job URLs', () => {
    expect(applicationSchema.safeParse({ ...validApplication, job_title: ' ' }).success).toBe(false)
    expect(applicationSchema.safeParse({ ...validApplication, company_name: '' }).success).toBe(false)
    expect(applicationSchema.safeParse({ ...validApplication, job_url: 'not-a-url' }).success).toBe(false)
  })
})
