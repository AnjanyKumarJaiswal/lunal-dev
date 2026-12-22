-- CreateEnum
CREATE TYPE "SlackInstallationStatus" AS ENUM ('ACTIVE', 'RECONNECT_REQUIRED', 'DISCONNECTED');

-- CreateEnum
CREATE TYPE "SlackOutputMode" AS ENUM ('STATUS_AND_LINK', 'SUMMARY');

-- CreateEnum
CREATE TYPE "SlackIdentityLinkStatus" AS ENUM ('ACTIVE', 'UNLINKED');

-- CreateTable
CREATE TABLE "SlackInstallation" (
    "id" TEXT NOT NULL,
    "slackTeamId" TEXT NOT NULL,
    "teamName" TEXT,
    "slackEnterpriseId" TEXT,
    "appId" TEXT,
    "botUserId" TEXT,
    "status" "SlackInstallationStatus" NOT NULL DEFAULT 'ACTIVE',
    "version" INTEGER NOT NULL DEFAULT 1,
    "policyVersion" INTEGER NOT NULL DEFAULT 1,
    "secret" TEXT,
    "grantedScopes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "dmEnabled" BOOLEAN NOT NULL DEFAULT false,
    "threadContextEnabled" BOOLEAN NOT NULL DEFAULT false,
    "fileImportEnabled" BOOLEAN NOT NULL DEFAULT false,
    "defaultOutputMode" "SlackOutputMode" NOT NULL DEFAULT 'STATUS_AND_LINK',
    "restrictToAllowedUsers" BOOLEAN NOT NULL DEFAULT false,
    "allowedSlackUserIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "defaultAgentCredentialId" TEXT,
    "defaultModel" TEXT,
    "defaultEffort" TEXT,
    "installedByUserId" TEXT,
    "lastVerifiedAt" TIMESTAMP(3),
    "lastRevokedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "disconnectedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SlackInstallation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SlackIntegrationAdmin" (
    "id" TEXT NOT NULL,
    "installationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "grantedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SlackIntegrationAdmin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SlackIdentityLink" (
    "id" TEXT NOT NULL,
    "installationId" TEXT NOT NULL,
    "slackTeamId" TEXT NOT NULL,
    "slackUserId" TEXT NOT NULL,
    "slackDisplayName" TEXT,
    "slackUsername" TEXT,
    "userId" TEXT NOT NULL,
    "status" "SlackIdentityLinkStatus" NOT NULL DEFAULT 'ACTIVE',
    "version" INTEGER NOT NULL DEFAULT 1,
    "defaultEnvironmentId" TEXT,
    "linkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unlinkedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SlackIdentityLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SlackChannelRule" (
    "id" TEXT NOT NULL,
    "installationId" TEXT NOT NULL,
    "slackTeamId" TEXT NOT NULL,
    "slackChannelId" TEXT NOT NULL,
    "channelName" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "allowSteering" BOOLEAN NOT NULL DEFAULT false,
    "threadContextEnabled" BOOLEAN,
    "fileImportEnabled" BOOLEAN,
    "outputMode" "SlackOutputMode",
    "defaultEnvironmentId" TEXT,
    "defaultAgentCredentialId" TEXT,
    "defaultModel" TEXT,
    "defaultEffort" TEXT,
    "policyVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SlackChannelRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SlackOAuthChallenge" (
    "id" TEXT NOT NULL,
    "stateHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "installationId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SlackOAuthChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SlackAccountLinkChallenge" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "installationId" TEXT NOT NULL,
    "slackTeamId" TEXT NOT NULL,
    "slackUserId" TEXT NOT NULL,
    "slackDisplayName" TEXT,
    "slackUsername" TEXT,
    "installationVersion" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "invalidatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SlackAccountLinkChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SlackInstallation_slackTeamId_key" ON "SlackInstallation"("slackTeamId");

-- CreateIndex
CREATE INDEX "SlackInstallation_status_idx" ON "SlackInstallation"("status");

-- CreateIndex
CREATE UNIQUE INDEX "SlackInstallation_id_slackTeamId_key" ON "SlackInstallation"("id", "slackTeamId");

-- CreateIndex
CREATE INDEX "SlackIntegrationAdmin_userId_idx" ON "SlackIntegrationAdmin"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SlackIntegrationAdmin_installationId_userId_key" ON "SlackIntegrationAdmin"("installationId", "userId");

-- CreateIndex
CREATE INDEX "SlackIdentityLink_installationId_status_idx" ON "SlackIdentityLink"("installationId", "status");

-- CreateIndex
CREATE INDEX "SlackIdentityLink_userId_status_idx" ON "SlackIdentityLink"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "SlackIdentityLink_slackTeamId_slackUserId_key" ON "SlackIdentityLink"("slackTeamId", "slackUserId");

-- CreateIndex
CREATE UNIQUE INDEX "SlackIdentityLink_installationId_userId_key" ON "SlackIdentityLink"("installationId", "userId");

-- CreateIndex
CREATE INDEX "SlackChannelRule_installationId_enabled_idx" ON "SlackChannelRule"("installationId", "enabled");

-- CreateIndex
CREATE UNIQUE INDEX "SlackChannelRule_installationId_slackChannelId_key" ON "SlackChannelRule"("installationId", "slackChannelId");

-- CreateIndex
CREATE UNIQUE INDEX "SlackChannelRule_slackTeamId_slackChannelId_key" ON "SlackChannelRule"("slackTeamId", "slackChannelId");

-- CreateIndex
CREATE UNIQUE INDEX "SlackOAuthChallenge_stateHash_key" ON "SlackOAuthChallenge"("stateHash");

-- CreateIndex
CREATE INDEX "SlackOAuthChallenge_userId_expiresAt_idx" ON "SlackOAuthChallenge"("userId", "expiresAt");

-- CreateIndex
CREATE INDEX "SlackOAuthChallenge_expiresAt_idx" ON "SlackOAuthChallenge"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "SlackAccountLinkChallenge_tokenHash_key" ON "SlackAccountLinkChallenge"("tokenHash");

-- CreateIndex
CREATE INDEX "SlackAccountLinkChallenge_installationId_slackUserId_idx" ON "SlackAccountLinkChallenge"("installationId", "slackUserId");

-- CreateIndex
CREATE INDEX "SlackAccountLinkChallenge_expiresAt_idx" ON "SlackAccountLinkChallenge"("expiresAt");

-- AddForeignKey
ALTER TABLE "SlackInstallation" ADD CONSTRAINT "SlackInstallation_installedByUserId_fkey" FOREIGN KEY ("installedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlackIntegrationAdmin" ADD CONSTRAINT "SlackIntegrationAdmin_installationId_fkey" FOREIGN KEY ("installationId") REFERENCES "SlackInstallation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlackIntegrationAdmin" ADD CONSTRAINT "SlackIntegrationAdmin_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlackIntegrationAdmin" ADD CONSTRAINT "SlackIntegrationAdmin_grantedByUserId_fkey" FOREIGN KEY ("grantedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlackIdentityLink" ADD CONSTRAINT "SlackIdentityLink_installationId_slackTeamId_fkey" FOREIGN KEY ("installationId", "slackTeamId") REFERENCES "SlackInstallation"("id", "slackTeamId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlackIdentityLink" ADD CONSTRAINT "SlackIdentityLink_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlackIdentityLink" ADD CONSTRAINT "SlackIdentityLink_defaultEnvironmentId_fkey" FOREIGN KEY ("defaultEnvironmentId") REFERENCES "Environment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlackChannelRule" ADD CONSTRAINT "SlackChannelRule_installationId_slackTeamId_fkey" FOREIGN KEY ("installationId", "slackTeamId") REFERENCES "SlackInstallation"("id", "slackTeamId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlackChannelRule" ADD CONSTRAINT "SlackChannelRule_defaultEnvironmentId_fkey" FOREIGN KEY ("defaultEnvironmentId") REFERENCES "Environment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlackOAuthChallenge" ADD CONSTRAINT "SlackOAuthChallenge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlackOAuthChallenge" ADD CONSTRAINT "SlackOAuthChallenge_installationId_fkey" FOREIGN KEY ("installationId") REFERENCES "SlackInstallation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlackAccountLinkChallenge" ADD CONSTRAINT "SlackAccountLinkChallenge_installationId_slackTeamId_fkey" FOREIGN KEY ("installationId", "slackTeamId") REFERENCES "SlackInstallation"("id", "slackTeamId") ON DELETE CASCADE ON UPDATE CASCADE;
