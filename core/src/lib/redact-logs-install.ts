// Imported first by the server (src/index.ts), so even what's logged while
// other modules load goes through it.
import { installLogRedaction } from './redact-logs.js'

installLogRedaction()
