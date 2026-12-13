-- CreateEnum
CREATE TYPE "CredentialKind" AS ENUM ('SANDBOX', 'AGENT');

-- DropIndex
DROP INDEX "ProviderCredential_userId_provider_idx";

-- AlterTable
ALTER TABLE "ProviderCredential" ADD COLUMN     "kind" "CredentialKind" NOT NULL DEFAULT 'SANDBOX';

-- CreateIndex
CREATE INDEX "ProviderCredential_userId_kind_provider_idx" ON "ProviderCredential"("userId", "kind", "provider");
