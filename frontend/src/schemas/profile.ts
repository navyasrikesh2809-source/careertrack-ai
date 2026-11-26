import { z } from 'zod'

const optionalUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(500)
    .refine((value) => value === '' || z.string().url().safeParse(value).success, {
      message: `Enter a valid ${label} URL or leave it blank.`,
    })

export const profileSchema = z.object({
  full_name: z.string().trim().max(200),
  headline: z.string().trim().max(300),
  location: z.string().trim().max(200),
  phone: z.string().trim().max(40),
  target_role: z.string().trim().max(200),
  experience_level: z.string().trim().max(80),
  linkedin_url: optionalUrl('LinkedIn'),
  portfolio_url: optionalUrl('portfolio'),
  github_url: optionalUrl('GitHub'),
  bio: z.string().max(5000),
})

export type ProfileFormValues = z.infer<typeof profileSchema>
