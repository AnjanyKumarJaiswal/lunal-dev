import { cardClass, rowsClass, SettingRow, SettingsFrame, SettingsSection } from '@/components/settings/SettingsFrame'
import { BackgroundSettings } from '@/components/settings/settingsParts'
import SwatchPicker from '@/components/settings/SwatchPicker'
import { ModePicker, ThemeGallery } from '@/components/settings/ThemePickers'
import Segmented from '@/components/ui/Segmented'
import { DOT_COLORS } from '@/lib/background'
import { setBrand, useBrand } from '@/lib/colorTheme'
import { setSidebarThreads, useSidebarThreads, type SidebarThreads } from '@/lib/sidebarThreads'

export default function AppearanceSettings() {
  const brand = useBrand()
  const sidebarThreads = useSidebarThreads()
  return (
    <SettingsFrame title="Appearance" description="How Lunal looks in this browser.">
      <SettingsSection>
        <div className={rowsClass}>
          <SettingRow title="Mode" description="Light, dark, or whichever your system uses.">
            <ModePicker />
          </SettingRow>
          <SettingRow title="Brand color" description="Your messages, and what's chosen.">
            <SwatchPicker label="Brand color" colors={DOT_COLORS} value={brand} onChange={setBrand} />
          </SettingRow>
        </div>
      </SettingsSection>
      <SettingsSection title="Theme" description="The colors, for light and dark.">
        <div className={`${cardClass} p-4`}>
          <ThemeGallery />
        </div>
      </SettingsSection>
      <SettingsSection title="Sidebar">
        <div className={rowsClass}>
          <SettingRow title="Threads" description="One list with the newest first, or grouped by environment.">
            <Segmented<SidebarThreads>
              label="Threads"
              value={sidebarThreads}
              onChange={setSidebarThreads}
              options={[
                { value: 'list', label: 'List' },
                { value: 'environments', label: 'By environment' },
              ]}
            />
          </SettingRow>
        </div>
      </SettingsSection>
      <SettingsSection title="New task page">
        <div className={rowsClass}>
          <BackgroundSettings />
        </div>
      </SettingsSection>
    </SettingsFrame>
  )
}
