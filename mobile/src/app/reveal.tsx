import { useQuery } from '@tanstack/react-query'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { HeaderButton } from '@/components/AppHeader'
import EmptyState from '@/components/EmptyState'
import Icon from '@/components/Icon'
import Loader from '@/components/Loader'
import Page from '@/components/Page'
import { Copy } from '@/components/tasks/TimelineRow'
import { Text } from '@/components/Text'
import { useAgentCatalog, useCredentials, useProviderCatalog } from '@/hooks/useProviders'
import { api, apiErrorMessage } from '@/lib/api'
import { monoFont, useColors } from '@/lib/theme'

/** What's saved for a key, to read or copy. Fetched when it's opened and dropped when it's closed. */
export default function Reveal() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const c = useColors()
  const credential = useCredentials().data?.find((key) => key.id === id)
  const agents = useAgentCatalog()
  const providers = useProviderCatalog()
  const connector = [...(agents.data ?? []), ...(providers.data ?? [])].find((item) => item.id === credential?.provider)
  const secret = useQuery({
    queryKey: ['reveal', id],
    queryFn: () => api.get<Record<string, string>>(`/credentials/${id}/reveal`),
    gcTime: 0,
    staleTime: 0,
    retry: false,
  })
  // Each saved field under its label: the API key's, or the plan sign-in's, or its own name.
  const labelOf = (key: string) =>
    connector?.fields.find((field) => field.key === key)?.label ??
    (connector?.subscription?.field.key === key ? connector.subscription.field.label : key)

  return (
    <>
      <Stack.Screen
        options={{
          title: credential?.label ?? 'Key',
          headerLeft: () => (
            <HeaderButton label="Close" onPress={() => router.back()}>
              <Icon ios="xmark" md="close" size={17} color={c.foreground} />
            </HeaderButton>
          ),
        }}
      />
      {secret.isPending ? (
        <Loader />
      ) : secret.isError ? (
        <EmptyState ios="exclamationmark.circle" md="error" title="Couldn't load the key" line={apiErrorMessage(secret.error)} />
      ) : (
        <Page>
          <Text style={[styles.note, { color: c.fgMuted }]}>What's saved for this key. Only you can see it.</Text>
          {Object.entries(secret.data).map(([key, value]) => (
            <View key={key} style={styles.field}>
              <Text style={[styles.label, { color: c.fgMuted }]}>{labelOf(key)}</Text>
              <View style={[styles.box, { backgroundColor: c.wash }]}>
                <Text selectable style={[styles.value, { color: c.foreground }]}>
                  {value}
                </Text>
                <Copy text={value} label={`Copy ${labelOf(key)}`} />
              </View>
            </View>
          ))}
        </Page>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  note: { fontSize: 14, lineHeight: 20 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '500' },
  box: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 10, padding: 12 },
  value: { flex: 1, fontFamily: monoFont, fontSize: 13, lineHeight: 20 },
})
