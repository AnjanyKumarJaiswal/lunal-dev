import { memo, useId } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'
import Icon from '@/components/Icon'
import MARKS from '@/components/marks.json'
import { Text } from '@/components/Text'
import { useColors, useIsDark } from '@/lib/theme'

/*
 * Agents' and sandbox providers' marks, web's own (AgentLogo, SandboxLogo and
 * sandbox-marks.json), as data in marks.json. A brand color has two shades,
 * for light and dark; black-and-white marks take the text color.
 */
interface Mark {
  viewBox: string
  paths: { d: string; evenOdd?: boolean; transform?: string; opacity?: number; fill?: string }[]
  /** Light, then dark. */
  color?: string[]
  /** From the bottom left corner to the top right. */
  gradient?: string[]
  /** Drawn as lines this wide, not filled. */
  stroke?: number
}
const marks = MARKS as Record<string, Mark>

export const hasLogo = (id: string) => id in marks

/** An agent's or a sandbox provider's mark, by id. One without a mark gets the robot. */
const Logo = memo(function Logo({
  id,
  size = 18,
  faded,
}: {
  id: string | undefined
  size?: number
  /** Not connected yet. */ faded?: boolean
}) {
  const c = useColors()
  const dark = useIsDark()
  const gradientId = useId()
  const mark = id ? marks[id] : undefined
  if (!mark) return <Icon ios="robot" md="smart_toy" size={size} color={c.fgMuted} />
  const paint = mark.gradient ? `url(#${gradientId})` : (mark.color?.[dark ? 1 : 0] ?? c.foreground)
  return (
    <Svg width={size} height={size} viewBox={mark.viewBox} opacity={faded ? 0.6 : 1}>
      {mark.gradient && (
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="1" x2="1" y2="0">
            {mark.gradient.map((color, i) => (
              <Stop key={color} offset={i / (mark.gradient!.length - 1)} stopColor={color} />
            ))}
          </LinearGradient>
        </Defs>
      )}
      {mark.paths.map((path, i) => (
        <Path
          key={i}
          d={path.d}
          transform={path.transform}
          opacity={path.opacity}
          fillRule={path.evenOdd ? 'evenodd' : undefined}
          {...(mark.stroke
            ? { fill: 'none', stroke: paint, strokeWidth: mark.stroke, strokeLinecap: 'round' as const }
            : { fill: path.fill ?? paint })}
        />
      ))}
    </Svg>
  )
})
export default Logo

/** A mark on a 36px raised tile, before a provider's name; its initial when it has none. */
export function LogoTile({ id, name }: { id: string; name: string }) {
  const c = useColors()
  return (
    <View style={[styles.tile, { backgroundColor: c.surface, borderColor: c.border }]}>
      {marks[id] ? <Logo id={id} /> : <Text style={[styles.initial, { color: c.foreground }]}>{name.charAt(0)}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  tile: { width: 36, height: 36, borderRadius: 8, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 13, fontWeight: '600' },
})
