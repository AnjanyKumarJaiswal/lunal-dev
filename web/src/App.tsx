import { AuthenticateWithRedirectCallback } from '@clerk/react'
import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom'
import AppShell from '@/components/layout/AppShell'
import AppLoader from '@/components/shared/AppLoader'
import ProtectedRoute from '@/components/shared/ProtectedRoute'
import RootRedirect from '@/components/shared/RootRedirect'
import AuthPage from '@/pages/AuthPage'
import DashboardPage from '@/pages/DashboardPage'
import EnvironmentPage from '@/pages/EnvironmentPage'
import EnvironmentsPage from '@/pages/EnvironmentsPage'
import GithubCallbackPage from '@/pages/GithubCallbackPage'
import NewTaskPage from '@/pages/NewTaskPage'
import AgentsSettings from '@/pages/settings/AgentsSettings'
import AppearanceSettings from '@/pages/settings/AppearanceSettings'
import GeneralSettings from '@/pages/settings/GeneralSettings'
import IntegrationsSettings from '@/pages/settings/IntegrationsSettings'
import PlanSettings from '@/pages/settings/PlanSettings'
import GithubSettingsPage from '@/components/settings/GithubSettings'
import SandboxesSettings from '@/pages/settings/SandboxesSettings'
import OnboardingPage from '@/pages/OnboardingPage'
import TaskPage from '@/pages/TaskPage'

/** The old Connections page's links land on the settings page that took its place. */
function OldConnections() {
  const [params] = useSearchParams()
  return <Navigate to={params.get('tab') === 'sandboxes' ? '/settings/sandboxes' : '/settings/agents'} replace />
}

export default function App() {
  // Local testing only: any page with ?loader shows the full-screen loader and stays on it.
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('loader')) return <AppLoader />
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route
        path="/sso-callback"
        element={
          // Google sign-ups (new accounts) take the sign-up branch.
          <AuthenticateWithRedirectCallback
            signInFallbackRedirectUrl="/dashboard"
            signUpFallbackRedirectUrl="/dashboard"
          />
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <OnboardingPage />
          </ProtectedRoute>
        }
      />
      {/* The old setup page's links. */}
      <Route path="/setup" element={<Navigate to="/onboarding" replace />} />
      <Route
        path="/github/callback"
        element={
          <ProtectedRoute skipOnboarding>
            <GithubCallbackPage />
          </ProtectedRoute>
        }
      />
      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/tasks/new" element={<NewTaskPage />} />
        <Route path="/tasks/:taskId" element={<TaskPage />} />
        <Route path="/environments" element={<EnvironmentsPage />} />
        <Route path="/environments/new" element={<EnvironmentPage />} />
        <Route path="/environments/:environmentId" element={<EnvironmentPage />} />
        <Route path="/agents" element={<AgentsSettings />} />
        <Route path="/sandboxes" element={<SandboxesSettings />} />
        <Route path="/settings" element={<GeneralSettings />} />
        <Route path="/settings/appearance" element={<AppearanceSettings />} />
        <Route path="/settings/plan" element={<PlanSettings />} />
        <Route path="/settings/agents" element={<AgentsSettings />} />
        <Route path="/settings/sandboxes" element={<SandboxesSettings />} />
        <Route path="/settings/integrations" element={<IntegrationsSettings />} />
        <Route path="/settings/environments" element={<EnvironmentsPage />} />
        <Route path="/settings/environments/new" element={<EnvironmentPage />} />
        <Route path="/settings/environments/:environmentId" element={<EnvironmentPage />} />
        <Route path="/settings/integrations/github" element={<GithubSettingsPage />} />
        <Route path="/settings/connections" element={<OldConnections />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
