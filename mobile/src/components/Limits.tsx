import type { AgentLimits, LimitWindow } from '@lunal/shared'
import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { shortAge } from '@/lib/time'
import { useColors } from '@/lib/theme'

/** "in 3h 12m", "in 4d 2h", "Dec 23": when a limit starts over. */
const resetIn = (at: number) => {
  const minutes = Math.round((at - Date.now()) / 60_000)
  if (minutes <= 0) return 'now'
  if (minutes < 60) return `in ${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `in ${hours}h ${minutes % 60}m`
  const days = Math.floor(hours / 24)
  return days < 7 ? `in ${days}d ${hours % 24}h` : new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** "copilot_pro" → "Copilot pro". */
export const planName = (plan: string) => (plan.charAt(0).toUpperCase() + plan.slice(1)).replaceAll('_', ' ')

/** The limit closest to running out: "5-hour 92% used". */
export const tightestLimit = (limits: AgentLimits) => {
  const tightest = [...limits.windows].sort((a, b) => b.usedPercent - a.usedPercent)[0]
  return tightest && `${tightest.label} ${Math.round(tightest.usedPercent)}% used`
}

/** When the numbers were read: "just now", "5h ago". */
export const limitsAge = (limits: AgentLimits) => {
  const age = shortAge(new Date(limits.at).toISOString())
  return age === 'now' ? 'just now' : `${age} ago`
}

/** An agent account's usage: a bar per limit with when it starts over, then credits and any block. */
export default function Limits({ limits }: { limits: AgentLimits }) {
  const c = useColors()
  if (!limits.windows.length && !limits.credits && !limits.blocked) return null
  return (
    <View style={styles.all}>
      {limits.windows.map((window) => (
        <Bar key={window.id} window={window} />
      ))}
      {(limits.blocked || limits.credits) && (
        <Text style={[styles.small, { color: c.fgSubtle }]}>
          {limits.blocked ? <Text style={{ color: c.danger }}>Limit reached{limits.credits ? ' · ' : ''}</Text> : null}
          {limits.credits}
        </Text>
      )}
    </View>
  )
}

function Bar({ window }: { window: LimitWindow }) {
  const c = useColors()
  const used = Math.round(window.usedPercent)
  const tone = used >= 95 ? c.danger : used >= 80 ? c.warning : null
  return (
    <View accessible accessibilityLabel={`${window.label}: ${used}% used`} style={styles.window}>
      <View style={styles.line}>
        <Text style={[styles.name, { color: c.fgMuted }]}>{window.label}</Text>
        {window.resetsAt !== undefined && <Text style={[styles.small, { color: c.fgFaint }]}>Resets {resetIn(window.resetsAt)}</Text>}
        <View style={styles.space} />
        <Text style={[styles.percent, { color: tone ?? c.fgMuted }]}>{used}%</Text>
      </View>
      <View style={[styles.track, { backgroundColor: c.washStrong }]}>
        <View style={[styles.fill, { width: `${Math.min(100, Math.max(used, 1.5))}%`, backgroundColor: tone ?? c.fgMuted }]} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  all: { gap: 12 },
  window: { gap: 6 },
  line: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  name: { fontSize: 13, fontWeight: '500' },
  small: { fontSize: 12.5 },
  space: { flex: 1 },
  percent: { fontSize: 13, fontWeight: '500', fontVariant: ['tabular-nums'] },
  track: { height: 5, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3 },
})
