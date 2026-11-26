import { createContext } from 'react'

export type AuthUser = {
  id: number
  email: string
  is_active: boolean
  is_verified: boolean
}

export type RegisterInput = { email: string; password: string; fullName: string }
export type LoginInput = { email: string; password: string }

export type AuthContextValue = {
  user: AuthUser | null
  loading: boolean
  authError: string | null
  login: (input: LoginInput) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
