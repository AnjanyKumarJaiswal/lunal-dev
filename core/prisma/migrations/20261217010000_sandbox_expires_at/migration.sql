-- When a sandbox with a fixed lifetime ends, so its work is saved before then.
ALTER TABLE "Sandbox" ADD COLUMN "expiresAt" TIMESTAMP(3);

CREATE INDEX "Sandbox_status_expiresAt_idx" ON "Sandbox"("status", "expiresAt");
