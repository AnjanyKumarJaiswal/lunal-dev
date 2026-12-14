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
      <div className="flex w-full max-w-[380px] flex-col items-start gap-1.5 px-1.5">
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="" width={32} height={32} className="size-8 rounded-lg border border-border" />
          <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.02em] text-foreground">Lunal</h1>
        </div>
        <p className="text-[14px] text-fg-muted">Run your AI agents in the cloud</p>
      </div>
      <AuthCard
        mode={mode}
        onModeChange={(next) => setParams(next === 'signup' ? { mode: 'signup' } : {}, { replace: true })}
      />
    </main>
  )
}
