import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ErrorState, LoadingState } from './Ui'
import { useAuth } from '../context/useAuth'

export function ProtectedRoute() {
  const { user, loading, authError } = useAuth()
  const location = useLocation()
  if (loading) return <LoadingState label="Checking your session..." />
  if (authError) return <ErrorState title="Session check failed" description={authError} />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}
