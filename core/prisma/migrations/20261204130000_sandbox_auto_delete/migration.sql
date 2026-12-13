-- AlterTable
ALTER TABLE "User" ADD COLUMN "sandboxDeleteDays" INTEGER NOT NULL DEFAULT 7;

-- AlterTable
ALTER TABLE "Sandbox" ADD COLUMN "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "Sandbox_pauseWhenIdle_status_lastActiveAt_idx" ON "Sandbox"("pauseWhenIdle", "status", "lastActiveAt");
