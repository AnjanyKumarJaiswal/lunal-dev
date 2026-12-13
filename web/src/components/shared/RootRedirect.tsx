import { useAuth } from '@clerk/react'
import { Navigate } from 'react-router-dom'
import AppLoader from '@/components/shared/AppLoader'

/** "/" has no page of its own: signed in → dashboard, otherwise → auth. */
export default function RootRedirect() {
  const { isLoaded, isSignedIn } = useAuth()

  if (!isLoaded) return <AppLoader />
  return <Navigate to={isSignedIn ? '/dashboard' : '/auth'} replace />
}
