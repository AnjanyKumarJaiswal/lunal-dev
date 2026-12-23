import { prisma } from '../lib/prisma.js'
import { recoverOrphanedSlackInstallation } from '../services/slack-install-service.js'

const [slackTeamId, userId] = process.argv.slice(2)
try {
  if (!slackTeamId || !userId) {
    throw new Error('Usage: pnpm --filter core exec tsx src/scripts/recover-slack-installation.ts <slackTeamId> <lunalUserId>')
  }
  await recoverOrphanedSlackInstallation(slackTeamId, userId)
  console.log('Slack integration admin assigned. The new admin can reconnect the workspace in Settings.')
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Slack installation recovery failed.')
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
}
