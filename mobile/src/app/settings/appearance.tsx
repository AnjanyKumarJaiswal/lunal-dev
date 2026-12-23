import type { ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Page from '@/components/Page'
import { Text } from '@/components/Text'
import { COLOR_THEMES, mix, type Palette, themeById } from '@/lib/colorThemes'
import { haptics } from '@/lib/feedback'
import { APPEARANCE_OPTIONS, setColorTheme, useAppearance, useColorTheme } from '@/lib/prefs'
import { useColors, useIsDark } from '@/lib/theme'

/** How Lunal looks on this phone: light or dark, and in which colors. Applies as it's picked. */
export default function Appearance() {
  const dark = useIsDark()
  const [mode, setMode] = useAppearance()
  const theme = themeById(useColorTheme())
  return (
    <Page>
      <Tiles title="Mode">
        {APPEARANCE_OPTIONS.map(({ value, label }) => (
          <Tile key={value} label={label} chosen={mode === value} onPress={() => setMode(value)}>
            {value === 'system' ? (
              <>
                <Preview palette={theme.light} />
                {/* The right half of the dark one, over the light one. */}
                <View style={styles.half}>
                  <View style={styles.whole}>
                    <Preview palette={theme.dark} />
                  </View>
                </View>
              </>
            ) : (
              <Preview palette={theme[value]} />
            )}
          </Tile>
        ))}
      </Tiles>
      <Tiles title="Theme">
        {COLOR_THEMES.map(({ id, name, darkOnly, ...palettes }) => (
          <Tile
            key={id}
            label={name}
            note={darkOnly && !dark ? 'Dark only' : undefined}
            chosen={theme.id === id}
            onPress={() => setColorTheme(id)}
          >
            <Preview palette={dark ? palettes.dark : palettes.light} />
          </Tile>
        ))}
      </Tiles>
    </Page>
  )
}

/** Three across. */
function Tiles({ title, children }: { title: string; children: ReactNode }) {
  const c = useColors()
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.title, { color: c.fgMuted }]}>
        {title}
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.tiles}>
        {children}
      </View>
    </View>
  )
}

function Tile({
  label,
  note,
  chosen,
  onPress,
  children,
}: {
  label: string
  note?: string
  chosen: boolean
  onPress: () => void
  children: ReactNode
}) {
  const c = useColors()
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: chosen }}
      accessibilityLabel={note ? `${label}, ${note}` : label}
      onPress={() => {
        if (chosen) return
        haptics.select()
        onPress()
      }}
      style={({ pressed }) => [styles.tile, pressed && { opacity: 0.8 }]}
    >
      <View style={styles.window}>
        {children}
        {/* Over the picture, so choosing one doesn't change its size. */}
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.edge,
            chosen ? { borderWidth: 1.5, borderColor: c.brand } : { borderWidth: StyleSheet.hairlineWidth, borderColor: c.borderStrong },
          ]}
        />
      </View>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.label, { color: chosen ? c.foreground : c.fgSubtle }]}>
        {label}
      </Text>
      {note ? (
        <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.note, { color: c.fgFaint }]}>
          {note}
        </Text>
      ) : null}
    </Pressable>
  )
}

/** Web's tiny window in a palette's colors: the sidebar, the page with a message and two lines, and the task box. */
function Preview({ palette: p }: { palette: Palette }) {
  return (
    <View style={[styles.preview, { backgroundColor: p.sidebar }]}>
      <View style={styles.side}>
        <View style={[styles.bar, { backgroundColor: mix(p.foreground, 18, p.sidebar) }]} />
      </View>
      <View style={[styles.page, { backgroundColor: p.background, borderColor: mix(p.foreground, 14, p.background) }]}>
        <View style={[styles.message, { backgroundColor: mix(p.foreground, 14, p.background) }]} />
        <View style={[styles.text, { width: '70%', backgroundColor: mix(p.foreground, 45, p.background) }]} />
        <View style={[styles.text, { width: '45%', backgroundColor: mix(p.foreground, 30, p.background) }]} />
        <View style={[styles.box, { backgroundColor: p.surface, borderColor: mix(p.foreground, 18, p.surface) }]}>
          <View style={[styles.dot, { backgroundColor: p.accent }]} />
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  title: { fontSize: 13, fontWeight: '500', paddingHorizontal: 4 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5, rowGap: 16 },
  tile: { width: '33.333%', paddingHorizontal: 5, alignItems: 'center' },
  window: { width: '100%', aspectRatio: 1.5, borderRadius: 8, overflow: 'hidden' },
  edge: { borderRadius: 8 },
  label: { fontSize: 13, fontWeight: '500', marginTop: 7 },
  note: { fontSize: 11.5, marginTop: 1 },
  half: { position: 'absolute', top: 0, bottom: 0, left: '50%', width: '50%', overflow: 'hidden' },
  whole: { position: 'absolute', top: 0, bottom: 0, left: '-100%', width: '200%' },
  preview: { flex: 1, flexDirection: 'row' },
  side: { width: '20%', padding: 5 },
  bar: { height: 5, borderRadius: 3 },
  page: { flex: 1, marginVertical: 5, marginRight: 5, padding: 6, gap: 3, borderRadius: 4, borderWidth: StyleSheet.hairlineWidth },
  message: { width: '33%', height: 5, borderRadius: 3, alignSelf: 'flex-end', marginBottom: 2 },
  text: { height: 3, borderRadius: 2 },
  box: {
    height: 11,
    marginTop: 'auto',
    alignItems: 'flex-end',
    justifyContent: 'center',
    borderRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 3,
  },
  dot: { width: 5, height: 5, borderRadius: 2 },
})
