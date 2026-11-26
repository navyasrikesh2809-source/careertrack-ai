import { describe, expect, it } from 'vitest'
import { interviewGenerationSchema, jobDescriptionSchema } from './interview'

describe('interview and job analysis validation', () => {
  it('accepts supported interview topics and a bounded question count', () => {
    expect(
      interviewGenerationSchema.safeParse({
        target_role: 'Backend Engineer',
        experience_level: 'Mid-level',
        category: 'FastAPI',
        count: 5,
      }).success,
    ).toBe(true)
    expect(
      interviewGenerationSchema.safeParse({
        target_role: 'Backend Engineer',
        experience_level: 'Mid-level',
        category: 'Unknown topic',
        count: 11,
      }).success,
    ).toBe(false)
  })

  it('requires a substantive job description', () => {
    expect(jobDescriptionSchema.safeParse({ job_description: 'Required.' }).success).toBe(false)
    expect(
      jobDescriptionSchema.safeParse({
        job_description: 'Required: experience building backend software.',
      }).success,
    ).toBe(true)
  })
})
