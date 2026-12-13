-- AlterTable
ALTER TABLE "User" ADD COLUMN "sandboxIdleMinutes" INTEGER NOT NULL DEFAULT 15;

-- AlterTable
ALTER TABLE "Sandbox" ADD COLUMN "pauseWhenIdle" BOOLEAN NOT NULL DEFAULT false;
