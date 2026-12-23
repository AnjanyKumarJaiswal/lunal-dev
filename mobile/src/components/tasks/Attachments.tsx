import { Image } from 'expo-image'
import { router } from 'expo-router'
import { memo, useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import Icon from '@/components/Icon'
import { Text } from '@/components/Text'
import { getToken } from '@/lib/api'
import { formatBytes, isImage, type Attachment, type AttachmentInfo } from '@/lib/attachments'
import { apiUrl } from '@/lib/config'
import { useColors } from '@/lib/theme'

/** The files picked for the next prompt, above the text. */
export function AttachmentTray({ items, onRemove }: { items: Attachment[]; onRemove: (id: string) => void }) {
  const c = useColors()
  if (!items.length) return null
  return (
    <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tray}>
      {items.map((item) => (
        <View key={item.id}>
          {isImage(item.mime) ? (
            <Image source={item.uri} style={[styles.thumb, { borderColor: c.border }]} accessibilityLabel={item.name} />
          ) : (
            <FileChip name={item.name} size={item.size} />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${item.name}`}
            hitSlop={12}
            onPress={() => onRemove(item.id)}
            style={[styles.remove, { backgroundColor: c.foreground, borderColor: c.surface }]}
          >
            <Icon ios="xmark" md="close" size={9} color={c.background} />
          </Pressable>
        </View>
      ))}
    </ScrollView>
  )
}

function FileChip({ name, size }: { name: string; size: number }) {
  const c = useColors()
  return (
    <View style={[styles.file, { backgroundColor: c.wash, borderColor: c.border }]}>
      <Icon ios="doc" md="description" size={18} color={c.fgSubtle} />
      <View style={styles.fileText}>
        <Text numberOfLines={1} style={[styles.fileName, { color: c.foreground }]}>
          {name}
        </Text>
        {size > 0 && <Text style={[styles.fileSize, { color: c.fgSubtle }]}>{formatBytes(size)}</Text>}
      </View>
    </View>
  )
}

/** The session, for pictures loaded straight from core. */
export const useAuthHeaders = (enabled = true) => {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null)
  useEffect(() => {
    if (!enabled) return
    let live = true
    void getToken().then((token) => live && setHeaders(token ? { Authorization: `Bearer ${token}` } : {}))
    return () => {
      live = false
    }
  }, [enabled])
  return headers
}

/** A sent picture: its bytes come once from core with the session, then from the phone's own cache. Opens full screen. */
function SentImage({ taskId, file, small }: { taskId: string; file: AttachmentInfo; small?: boolean }) {
  const c = useColors()
  const headers = useAuthHeaders(!file.preview)
  const uri = file.preview ?? `${apiUrl}/tasks/${taskId}/attachments/${file.id}`
  const side = small ? 72 : 160
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={`View ${file.name}`}
      onPress={() => router.push({ pathname: '/image', params: { uri, name: file.name, cacheKey: file.id } })}
    >
      <Image
        source={file.preview ? uri : headers ? { uri, headers, cacheKey: file.id } : null}
        cachePolicy="disk"
        recyclingKey={file.id}
        transition={120}
        style={{
          width: side,
          height: side,
          borderRadius: 12,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.border,
          backgroundColor: c.wash,
        }}
      />
    </Pressable>
  )
}

/** A sent message's files, above its text: pictures as thumbnails, other files as chips. */
export const SentAttachments = memo(function SentAttachments({
  taskId,
  files,
  small,
}: {
  taskId: string
  files: AttachmentInfo[] | undefined
  small?: boolean
}) {
  if (!files?.length) return null
  return (
    <View style={styles.sent}>
      {files.map((file) =>
        isImage(file.mime) ? (
          <SentImage key={file.id} taskId={taskId} file={file} small={small} />
        ) : (
          <FileChip key={file.id} name={file.name} size={file.size} />
        ),
      )}
    </View>
  )
})

const styles = StyleSheet.create({
  tray: { gap: 10, paddingHorizontal: 14, paddingTop: 4, paddingBottom: 10 },
  thumb: { width: 56, height: 56, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth },
  remove: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  file: {
    height: 56,
    maxWidth: 220,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
  },
  fileText: { flexShrink: 1 },
  fileName: { fontSize: 13.5, fontWeight: '500' },
  fileSize: { fontSize: 12 },
  sent: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 },
})
