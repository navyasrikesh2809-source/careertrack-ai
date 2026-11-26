import { describe, expect, it } from 'vitest'
import { loginSchema, registerSchema, resetPasswordSchema } from './auth'

describe('authentication form validation', () => {
  it('accepts a valid registration and rejects mismatched passwords', () => {
    const valid = {
      fullName: 'Career Seeker',
      email: 'person@example.com',
      password: 'SecurePassword123!',
      confirmPassword: 'SecurePassword123!',
    }

    expect(registerSchema.safeParse(valid).success).toBe(true)
    expect(
      registerSchema.safeParse({ ...valid, confirmPassword: 'DifferentPassword123!' }).success,
    ).toBe(false)
  })

  it('rejects invalid emails and short passwords', () => {
    expect(loginSchema.safeParse({ email: 'invalid', password: 'secret' }).success).toBe(false)
  })

  it('requires matching, sufficiently long reset passwords', () => {
    expect(
      resetPasswordSchema.safeParse({
        password: 'ReplacementPassword456!',
        confirmPassword: 'ReplacementPassword456!',
      }).success,
    ).toBe(true)
    expect(
      resetPasswordSchema.safeParse({
        password: 'short',
        confirmPassword: 'short',
      }).success,
    ).toBe(false)
  })
})
