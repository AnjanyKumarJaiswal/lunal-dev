-- CreateEnum
CREATE TYPE "SlackAdminAuditAction" AS ENUM ('INSTALLED', 'REINSTALLED', 'ADMIN_GRANTED', 'ADMIN_REVOKED', 'DISCONNECTED', 'POLICY_UPDATED', 'CHANNEL_UPDATED', 'CHANNEL_DELETED', 'PROVIDER_REVOKED', 'PROVIDER_TOKEN_INVALIDATED');

-- CreateTable
CREATE TABLE "SlackAdminAuditEvent" (
    "id" TEXT NOT NULL,
    "installationId" TEXT NOT NULL,
    "actorUserId" TEXT,
    "targetUserId" TEXT,
    "action" "SlackAdminAuditAction" NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SlackAdminAuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SlackAdminAuditEvent_installationId_createdAt_idx" ON "SlackAdminAuditEvent"("installationId", "createdAt");

-- AddForeignKey
ALTER TABLE "SlackAdminAuditEvent" ADD CONSTRAINT "SlackAdminAuditEvent_installationId_fkey" FOREIGN KEY ("installationId") REFERENCES "SlackInstallation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlackAdminAuditEvent" ADD CONSTRAINT "SlackAdminAuditEvent_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlackAdminAuditEvent" ADD CONSTRAINT "SlackAdminAuditEvent_targetUserId_fkey" FOREIGN KEY ("targetUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
