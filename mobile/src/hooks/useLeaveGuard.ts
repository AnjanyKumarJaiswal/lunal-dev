import { usePreventRemove } from 'expo-router'
import { useState } from 'react'
import { confirmDestructive } from '@/lib/feedback'

/** Asks before leaving a screen with changes that aren't saved. Call what it gives back before leaving on purpose (after a save). */
export const useLeaveGuard = (changed: boolean) => {
  const [leaving, setLeaving] = useState(false)
  const release = usePreventRemove(changed && !leaving, ({ repeat }) => {
    void confirmDestructive('Discard your changes?', "They aren't saved yet.", 'Discard').then((yes) => {
      if (!yes) return
      setLeaving(true)
      repeat()
    })
  })
  return () => {
    setLeaving(true)
    release()
  }
}
