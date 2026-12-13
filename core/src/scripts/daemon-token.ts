import { daemonToken } from '../lib/crypto.js'

/*
 * Prints the daemon token for a sandbox, to run the daemon by hand against
 * this server while developing:
 *
 *   pnpm --filter core daemon:token <sandboxId>
 *   LUNAL_URL=http://localhost:4000 LUNAL_TOKEN=<token> pnpm --filter daemon dev
 */

const sandboxId = process.argv[2]
if (!sandboxId) {
  console.error('Usage: pnpm --filter core daemon:token <sandboxId>')
  process.exit(1)
}
console.log(daemonToken(sandboxId))
