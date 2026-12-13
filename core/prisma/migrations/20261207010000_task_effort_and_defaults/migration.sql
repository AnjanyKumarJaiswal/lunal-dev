-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "effort" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "defaultAgentCredentialId" TEXT,
ADD COLUMN     "defaultEffort" TEXT,
ADD COLUMN     "defaultModel" TEXT;
