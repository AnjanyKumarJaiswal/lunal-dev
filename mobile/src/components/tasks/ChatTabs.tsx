import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import Icon from '@/components/Icon'
import Logo from '@/components/Logo'
import { Pulse } from '@/components/Motion'
import { showActions } from '@/components/Sheet'
import { Text } from '@/components/Text'
import type { TaskChat } from '@/hooks/useTasks'
import { haptics } from '@/lib/feedback'
import { useColors } from '@/lib/theme'

/** A task's chats, and + for another: they share its sandbox and can run at once. Hold one to close it, unless it's the only one. */
export default function ChatTabs({
  chats,
  activeId,
  agentOf,
  onSelect,
  onNew,
  onClose,
  canClose,
}: {
  chats: TaskChat[]
  activeId: string | undefined
  agentOf: (chat: TaskChat) => { id: string | undefined; name: string }
  onSelect: (id: string) => void
  /** Left out when the task can't take another (it's archived). */
  onNew?: () => void
  onClose: (id: string) => void
  canClose: (id: string) => boolean
}) {
  const c = useColors()
  return (
    <View style={[styles.bar, { borderBottomColor: c.border }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} accessibilityRole="tablist">
        {chats.map((chat) => {
          const agent = agentOf(chat)
          const active = chat.id === activeId
          const label = chat.title ?? (chat.number ? `${agent.name} ${chat.number}` : agent.name)
          return (
            <Pressable
              key={chat.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={chat.status === 'RUNNING' ? `${label}, working` : label}
              onPress={() => onSelect(chat.id)}
              delayLongPress={350}
              onLongPress={() => {
                if (!canClose(chat.id)) return
                haptics.press()
                showActions(label, [
                  {
                    label: 'Close chat',
                    icon: <Icon ios="xmark" md="close" color={c.danger} />,
                    destructive: true,
                    onPress: () => onClose(chat.id),
                  },
                ])
              }}
              style={({ pressed }) => [styles.tab, (active || pressed) && { backgroundColor: active ? c.washStrong : c.wash }]}
            >
              <Pulse on={chat.status === 'RUNNING'}>
                <Logo id={agent.id} size={14} />
              </Pulse>
              <Text numberOfLines={1} style={[styles.label, { color: active ? c.foreground : c.fgMuted }]}>
                {label}
              </Text>
            </Pressable>
          )
        })}
        {onNew && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="New chat"
            hitSlop={8}
            onPress={onNew}
            style={({ pressed }) => [styles.add, pressed && { backgroundColor: c.washStrong }]}
          >
            <Icon ios="plus" md="add" size={16} color={c.fgMuted} />
          </Pressable>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { borderBottomWidth: StyleSheet.hairlineWidth },
  tabs: { alignItems: 'center', gap: 2, paddingHorizontal: 10, paddingBottom: 6 },
  tab: { height: 34, maxWidth: 190, flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 8, paddingHorizontal: 10 },
  label: { flexShrink: 1, fontSize: 13.5, fontWeight: '500' },
  add: { width: 34, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
})
