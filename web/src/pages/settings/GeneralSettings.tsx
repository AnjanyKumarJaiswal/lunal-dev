import { rowsClass, SettingRow, SettingsFrame, SettingsSection } from '@/components/settings/SettingsFrame'
import { TaskDefaults } from '@/components/settings/settingsParts'
import { EmptyState } from '@/components/ui/Card'
import Segmented from '@/components/ui/Segmented'
import { Loading } from '@/components/ui/Spinner'
import { useSettings } from '@/hooks/useSettings'
import { playAskSound, setSoundsEnabled, useSoundsEnabled } from '@/lib/sounds'

function SoundSettings() {
  const on = useSoundsEnabled()
  return (
    <SettingsSection title="Sounds">
      <div className={rowsClass}>
        <SettingRow title="Agent sounds" description="A double pop when an agent asks you something, a ting when it finishes.">
          <Segmented<'on' | 'off'>
            label="Agent sounds"
            value={on ? 'on' : 'off'}
            onChange={(value) => {
              setSoundsEnabled(value === 'on')
              if (value === 'on') playAskSound()
            }}
            options={[
              { value: 'on', label: 'On' },
              { value: 'off', label: 'Off' },
            ]}
          />
        </SettingRow>
      </div>
    </SettingsSection>
  )
}

export default function GeneralSettings() {
  const settings = useSettings()
  return (
    <SettingsFrame title="General" description="How Lunal starts your tasks.">
      {settings.isLoading ? (
        <Loading className="py-24" />
      ) : settings.isError || !settings.data ? (
        <EmptyState title="Couldn't load settings" description="Refresh the page to try again." />
      ) : (
        <TaskDefaults settings={settings.data} />
      )}
      <SoundSettings />
    </SettingsFrame>
  )
}
