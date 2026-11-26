import { z } from 'zod'
import { interviewCategories } from '../services/interviews'

export const interviewGenerationSchema = z.object({
  target_role: z.string().trim().min(1, 'Enter a target role.').max(200),
  experience_level: z.string().trim().min(1, 'Choose an experience level.').max(80),
  category: z.enum(interviewCategories),
  count: z.number().int().min(1).max(10),
})

export type InterviewGenerationValues = z.infer<typeof interviewGenerationSchema>

export const jobDescriptionSchema = z.object({
  job_description: z.string().trim().min(20, 'Paste a longer job description.').max(30000),
})

export type JobDescriptionValues = z.infer<typeof jobDescriptionSchema>
