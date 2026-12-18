import { SettingsFrame } from '@/components/settings/SettingsFrame'
import { BranchSettings, TaskDefaults } from '@/components/settings/settingsParts'
import { EmptyState } from '@/components/ui/Card'
import { Loading } from '@/components/ui/Spinner'
import { useSettings } from '@/hooks/useSettings'

export default function GeneralSettings() {
  const settings = useSettings()
  return (
    <SettingsFrame title="General" description="How Lunal starts your tasks.">
      {settings.isLoading ? (
        <Loading className="py-24" />
      ) : settings.isError || !settings.data ? (
        <EmptyState title="Couldn't load settings" description="Refresh the page to try again." />
      ) : (
        <>
          <TaskDefaults settings={settings.data} />
          <BranchSettings settings={settings.data} />
        </>
      )}
    </SettingsFrame>
  )
}
