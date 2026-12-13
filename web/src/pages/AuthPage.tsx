import { useAuth } from '@clerk/react'
import { Navigate, useSearchParams } from 'react-router-dom'
import AuthCard, { type AuthMode } from '@/components/auth/AuthCard'
import AppLoader from '@/components/shared/AppLoader'
import ThemeToggle from '@/components/shared/ThemeToggle'

export default function AuthPage() {
  const { isLoaded, isSignedIn } = useAuth()
  const [params, setParams] = useSearchParams()
  const mode: AuthMode = params.get('mode') === 'signup' ? 'signup' : 'signin'

  if (!isLoaded) return <AppLoader />
  if (isSignedIn) return <Navigate to="/dashboard" replace />

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <ThemeToggle />
      <AuthCard
        mode={mode}
        onModeChange={(next) => setParams(next === 'signup' ? { mode: 'signup' } : {}, { replace: true })}
      />
    </main>
  )
}
