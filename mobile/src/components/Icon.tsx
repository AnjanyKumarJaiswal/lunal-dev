import { SymbolView } from 'expo-symbols'
import type { ComponentProps } from 'react'
import Svg, { Path } from 'react-native-svg'

type Names = ComponentProps<typeof SymbolView>['name']
type SF = Extract<Names, string>
type Material = NonNullable<Extract<Names, object>['android']>

/**
 * Glyphs SF Symbols doesn't have, drawn on iOS instead: Material Symbols outlines
 * (Apache 2.0, 24px grid), so iOS shows the same glyph as Android and the web build.
 */
const drawn = {
  // Material `smart_toy`: a robot head, for agents.
  robot:
    'M20 9V7c0-1.1-.9-2-2-2h-3c0-1.66-1.34-3-3-3S9 3.34 9 5H6c-1.1 0-2 .9-2 2v2c-1.66 0-3 1.34-3 3s1.34 3 3 3v4c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-4c1.66 0 3-1.34 3-3s-1.34-3-3-3m-2 10H6V7h12zm-9-6c-.83 0-1.5-.67-1.5-1.5S8.17 10 9 10s1.5.67 1.5 1.5S9.83 13 9 13m7.5-1.5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5.67-1.5 1.5-1.5 1.5.67 1.5 1.5M8 15h8v2H8z',
} as const
type Drawn = keyof typeof drawn
const isDrawn = (name: string): name is Drawn => Object.hasOwn(drawn, name)

/**
 * An icon: an SF Symbol on iOS, a Material Symbol on Android and the web build
 * (design.md 5.1). Where SF Symbols has no match, `ios` names one of the glyphs
 * above instead. Decorative: the control it's in carries the label.
 */
export default function Icon({ ios, md, size = 20, color }: { ios: SF | Drawn; md: Material; size?: number; color: string }) {
  const own = isDrawn(ios) ? drawn[ios] : null
  return (
    <SymbolView
      name={{ ios: own ? undefined : (ios as SF), android: md, web: md }}
      size={size}
      tintColor={color}
      fallback={
        own ? (
          <Svg width={size} height={size} viewBox="0 0 24 24">
            <Path fill={color} d={own} />
          </Svg>
        ) : undefined
      }
    />
  )
}
