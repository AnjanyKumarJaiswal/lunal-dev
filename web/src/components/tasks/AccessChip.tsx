import type { AccessMode } from '@lunal/shared'
import { IconLock } from '@/icons'
import ChipSelect from '@/components/tasks/ChipSelect'
import { ACCESS_OPTIONS } from '@/lib/accessMode'

/** How much the agent may do without asking. */
export default function AccessChip({ value, onChange }: { value: AccessMode; onChange: (value: AccessMode) => void }) {
  return <ChipSelect label="Access" icon={<IconLock />} value={value} options={ACCESS_OPTIONS} onChange={onChange} menuWidth="w-64" heading="Access" />
}
