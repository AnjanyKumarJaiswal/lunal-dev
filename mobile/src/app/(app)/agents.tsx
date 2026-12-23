import LoadFailed from '@/components/LoadFailed'
import { SkeletonRows } from '@/components/Motion'
import Page from '@/components/Page'
import Connectors from '@/components/setup/Connectors'
import { useAgentCatalog, useCredentials } from '@/hooks/useProviders'
import { useRefresh } from '@/hooks/useRefresh'

/** Agents: the coding agents that do the work, on your own keys or plans, and how much of each is used. */
export default function Agents() {
  const agents = useAgentCatalog()
  const credentials = useCredentials()
  const refresh = useRefresh(credentials.refetch)
  const failed = (!agents.data && agents.error) || (!credentials.data && credentials.error)
  if (failed) {
    return (
      <LoadFailed
        title="Couldn't load agents"
        error={failed}
        retrying={agents.isFetching || credentials.isFetching}
        onRetry={() => void Promise.all([agents.refetch(), credentials.refetch()])}
      />
    )
  }
  return (
    <Page refreshControl={refresh}>
      {agents.data && credentials.data ? (
        <Connectors kind="AGENT" catalog={agents.data} credentials={credentials.data} sandboxes={[]} />
      ) : (
        <SkeletonRows />
      )}
    </Page>
  )
}
