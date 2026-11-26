import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import axios from 'axios'
import { api } from '../services/api'
import { AUTH_EXPIRED_EVENT, clearAccessToken, getAccessToken, setAccessToken } from '../services/authToken'
import { AuthContext, type AuthUser, type LoginInput, type RegisterInput } from './auth-context'

type AuthResponse = {
  access_token: string
  token_type: 'bearer'
  user: AuthUser
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(() => Boolean(getAccessToken()))
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const handleExpired = () => {
      clearAccessToken()
      setUser(null)
      setAuthError(null)
      setLoading(false)
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired)
    const token = getAccessToken()
    if (!token) {
      return () => {
        active = false
        window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired)
      }
    }

    api
      .get<AuthUser>('/auth/me')
      .then(({ data }) => {
        if (active && getAccessToken() === token) setUser(data)
      })
      .catch((error: unknown) => {
        if (
          active &&
          getAccessToken() === token &&
          axios.isAxiosError(error) &&
          error.response?.status === 401
        ) {
          clearAccessToken()
        } else if (active && getAccessToken() === token) {
          setAuthError('Could not verify your session. Check your connection and reload.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired)
    }
  }, [])

  const acceptAuthResponse = useCallback((response: AuthResponse) => {
    setAccessToken(response.access_token)
    setUser(response.user)
    setAuthError(null)
  }, [])

  const login = useCallback(
    async (input: LoginInput) => {
      const { data } = await api.post<AuthResponse>('/auth/login', input)
      acceptAuthResponse(data)
    },
    [acceptAuthResponse],
  )

  const register = useCallback(
    async (input: RegisterInput) => {
      const { data } = await api.post<AuthResponse>('/auth/register', {
        email: input.email,
        password: input.password,
        full_name: input.fullName,
      })
      acceptAuthResponse(data)
    },
    [acceptAuthResponse],
  )

  const logout = useCallback(async () => {
    try {
      if (getAccessToken()) await api.post('/auth/logout')
    } finally {
      clearAccessToken()
      setUser(null)
      setAuthError(null)
    }
  }, [])

  const value = useMemo(
    () => ({ user, loading, authError, login, register, logout }),
    [user, loading, authError, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
