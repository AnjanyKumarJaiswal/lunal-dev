import { blaxelProvider } from './providers/blaxel.js'
import { daytonaProvider } from './providers/daytona.js'
import { e2bProvider, novitaProvider } from './providers/e2b.js'
import { freestyleProvider } from './providers/freestyle.js'
import { hopxProvider } from './providers/hopx.js'
import { koyebProvider } from './providers/koyeb.js'
import { modalProvider } from './providers/modal.js'
import { morphProvider } from './providers/morph.js'
import { spritesProvider } from './providers/sprites.js'
import { upstashProvider } from './providers/upstash.js'
import { tensorlakeProvider } from './providers/tensorlake.js'
import { maritimeProvider } from './providers/maritime.js'
import { beamProvider } from './providers/beam.js'
import { codesandboxProvider } from './providers/codesandbox.js'
import { northflankProvider } from './providers/northflank.js'
import { createosProvider } from './providers/createos.js'
import { superserveProvider } from './providers/superserve.js'
import { boatProvider } from './providers/boat.js'
import { langsmithProvider } from './providers/langsmith.js'
import { unikraftProvider } from './providers/unikraft.js'
import { isloProvider } from './providers/islo.js'
import { agent37Provider } from './providers/agent37.js'
import { vercelProvider } from './providers/vercel.js'
import type { SandboxProvider } from './types.js'

/**
 * Every supported provider, in the order Settings lists them. Adding one =
 * write an adapter and list it here. Any Linux machine with a way to run a
 * command works: the daemon is installed at start where the image lacks it.
 */
const providers: SandboxProvider[] = [
  e2bProvider,
  daytonaProvider,
  modalProvider,
  vercelProvider,
  spritesProvider,
  blaxelProvider,
  morphProvider,
  freestyleProvider,
  koyebProvider,
  novitaProvider,
  hopxProvider,
  upstashProvider,
  tensorlakeProvider,
  maritimeProvider,
  beamProvider,
  codesandboxProvider,
  northflankProvider,
  createosProvider,
  superserveProvider,
  boatProvider,
  langsmithProvider,
  unikraftProvider,
  isloProvider,
  agent37Provider,
]

const byId = new Map(providers.map((provider) => [provider.info.id, provider]))

export const listProviders = () => providers.map((provider) => provider.info)

export const getProvider = (id: string): SandboxProvider | undefined => byId.get(id)
