import { useAuth } from '@clerk/react'
import { Navigate, useSearchParams } from 'react-router-dom'
import AuthCard, { type AuthMode } from '@/components/auth/AuthCard'
import AppLoader from '@/components/shared/AppLoader'

export default function AuthPage() {
  const { isLoaded, isSignedIn } = useAuth()
  const [params, setParams] = useSearchParams()
  const mode: AuthMode = params.get('mode') === 'signup' ? 'signup' : 'signin'

  if (!isLoaded) return <AppLoader />
  if (isSignedIn) return <Navigate to="/dashboard" replace />

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <img src="/logo.png" alt="" width={44} height={44} className="size-11 rounded-xl border border-border" />
        <div>
          <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.02em] text-foreground">Lunal</h1>
          <p className="mt-1 text-[14px] text-fg-muted">Run your AI agents in the cloud</p>
        </div>
      </div>
      <AuthCard
        mode={mode}
        onModeChange={(next) => setParams(next === 'signup' ? { mode: 'signup' } : {}, { replace: true })}
      />
    </main>
  )
}
