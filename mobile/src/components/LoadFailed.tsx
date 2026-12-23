import { StyleSheet, View } from 'react-native'
import Button from '@/components/Button'
import EmptyState from '@/components/EmptyState'
import { apiErrorMessage } from '@/lib/api'

/** What a screen couldn't load, why, and Try again. */
export default function LoadFailed({
  title,
  error,
  retrying,
  onRetry,
}: {
  title: string
  error: unknown
  retrying: boolean
  onRetry: () => void
}) {
  return (
    <EmptyState ios="exclamationmark.circle" md="error" title={title} line={apiErrorMessage(error)}>
      <View style={styles.retry}>
        <Button label="Try again" variant="secondary" loading={retrying} onPress={onRetry} />
      </View>
    </EmptyState>
  )
}

const styles = StyleSheet.create({ retry: { marginTop: 12, minWidth: 140 } })
