import { useState } from 'react'
import { RefreshControl } from 'react-native'
import { useColors } from '@/lib/theme'

/** Pull to refresh for a screen's queries: the spinner is for the pull, not for reloads that happen on their own. */
export const useRefresh = (...refetch: (() => Promise<unknown>)[]) => {
  const c = useColors()
  const [refreshing, setRefreshing] = useState(false)
  const refresh = async () => {
    setRefreshing(true)
    await Promise.allSettled(refetch.map((again) => again()))
    setRefreshing(false)
  }
  return <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={c.fgSubtle} />
}
