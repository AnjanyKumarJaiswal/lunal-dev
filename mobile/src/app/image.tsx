import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'
import { useAuthHeaders } from '@/components/tasks/Attachments'
import { Text } from '@/components/Text'
import { apiUrl } from '@/lib/config'

/** A picture on its own, black around it: pinch to zoom on iOS, tap it (or ×) to close. */
export default function ImageScreen() {
  const { uri, name, cacheKey } = useLocalSearchParams<{ uri: string; name?: string; cacheKey?: string }>()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  // The session goes to core and nowhere else, whatever address this was opened with.
  const own = uri.startsWith(`${apiUrl}/`) && !uri.includes('..')
  const headers = useAuthHeaders(own)
  const [failed, setFailed] = useState(false)
  return (
    <View style={styles.screen}>
      <ScrollView
        maximumZoomScale={5}
        minimumZoomScale={1}
        centerContent
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.center}
      >
        {failed ? (
          <Text style={styles.note}>Couldn't load this picture.</Text>
        ) : (
          <Pressable accessibilityLabel={name || 'Picture'} onPress={() => router.back()}>
            <Image
              source={!own ? uri : headers ? { uri, headers, cacheKey } : null}
              contentFit="contain"
              cachePolicy="disk"
              onError={() => setFailed(true)}
              style={{ width, height: height - insets.top - insets.bottom }}
            />
          </Pressable>
        )}
      </ScrollView>
      <View style={[styles.bar, { top: insets.top + 4 }]} pointerEvents="box-none">
        <Text numberOfLines={1} style={styles.name}>
          {name}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={8} onPress={() => router.back()} style={styles.close}>
          <Icon ios="xmark" md="close" size={16} color="#ffffff" />
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  note: { color: '#a1a1a6', fontSize: 15 },
  bar: { position: 'absolute', left: 16, right: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { flex: 1, color: '#ffffff', fontSize: 14, opacity: 0.8 },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(60, 60, 64, 0.8)',
  },
})
