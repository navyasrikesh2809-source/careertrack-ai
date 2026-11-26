import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

type AuthContextValue = { isAuthenticated: boolean; user: { email: string } | null; logout: () => void }
const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated] = useState(false)
  const value = useMemo<AuthContextValue>(() => ({
    isAuthenticated,
    user: null,
    logout: () => undefined,
  }), [isAuthenticated])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
