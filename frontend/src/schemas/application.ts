import { z } from 'zod'
import { applicationStatuses } from '../services/applications'

export const applicationSchema = z.object({
  job_title: z.string().trim().min(1, 'Enter a job title.').max(250),
  company_name: z.string().trim().min(1, 'Enter a company name.').max(250),
  job_description: z.string().optional(),
  location: z.string().max(250),
  employment_type: z.string().max(80),
  salary_range: z.string().max(120),
  application_date: z.string().min(1, 'Choose an application date.'),
  status: z.enum(applicationStatuses),
  job_url: z
    .string()
    .max(2000)
    .refine((value) => value === '' || z.string().url().safeParse(value).success, {
      message: 'Enter a valid URL or leave this field blank.',
    }),
  notes: z.string().optional(),
  interview_at: z.string(),
})

export type ApplicationFormValues = z.infer<typeof applicationSchema>
