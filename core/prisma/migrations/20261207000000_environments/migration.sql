-- CreateEnum
CREATE TYPE "EnvironmentSnapshotStatus" AS ENUM ('BUILDING', 'READY', 'FAILED');

-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "environmentId" TEXT,
ADD COLUMN     "size" TEXT;

-- CreateTable
CREATE TABLE "Environment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "repoFullName" TEXT NOT NULL,
    "baseBranch" TEXT,
    "setupScript" TEXT NOT NULL DEFAULT '',
    "updateScript" TEXT NOT NULL DEFAULT '',
    "envVars" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Environment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EnvironmentSnapshot" (
    "id" TEXT NOT NULL,
    "environmentId" TEXT NOT NULL,
    "credentialId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "status" "EnvironmentSnapshotStatus" NOT NULL DEFAULT 'BUILDING',
    "externalId" TEXT,
    "setupHash" TEXT NOT NULL,
    "commit" TEXT,
    "repoPath" TEXT,
    "error" TEXT,
    "log" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EnvironmentSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Environment_userId_updatedAt_idx" ON "Environment"("userId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Environment_userId_name_key" ON "Environment"("userId", "name");

-- CreateIndex
CREATE INDEX "EnvironmentSnapshot_status_updatedAt_idx" ON "EnvironmentSnapshot"("status", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "EnvironmentSnapshot_environmentId_credentialId_key" ON "EnvironmentSnapshot"("environmentId", "credentialId");

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_environmentId_fkey" FOREIGN KEY ("environmentId") REFERENCES "Environment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Environment" ADD CONSTRAINT "Environment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnvironmentSnapshot" ADD CONSTRAINT "EnvironmentSnapshot_environmentId_fkey" FOREIGN KEY ("environmentId") REFERENCES "Environment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnvironmentSnapshot" ADD CONSTRAINT "EnvironmentSnapshot_credentialId_fkey" FOREIGN KEY ("credentialId") REFERENCES "ProviderCredential"("id") ON DELETE CASCADE ON UPDATE CASCADE;
