import { quickInput } from '@/lib/quickInput'
import { COMMANDS, isCommandId } from '@/lib/shortcuts/commands'
import { availableCommands, runCommand } from '@/lib/shortcuts/dispatcher'
import { formatShortcut } from '@/lib/shortcuts/keys'
import { keysFor } from '@/lib/shortcuts/store'

/** The command palette: what can be done here, by name, each with its keys. */
export const openCommandPalette = async () => {
  const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const items = availableCommands()
    .filter((id) => !(COMMANDS[id] as { hidden?: boolean }).hidden)
    .map((id) => {
      const key = keysFor(id)[0]
      return { label: COMMANDS[id].label, description: COMMANDS[id].group, value: id, hint: key ? formatShortcut(key) : undefined }
    })
  const picked = await quickInput({ placeholder: 'Type a command', items })
  // Back where you were, so the command acts there (and Escape returns you).
  focused?.focus({ preventScroll: true })
  if (picked && isCommandId(picked)) runCommand(picked)
}
