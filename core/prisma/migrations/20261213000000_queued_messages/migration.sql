-- Prompts sent while a chat is running wait in line.
ALTER TYPE "MessageStatus" ADD VALUE 'QUEUED';
ALTER TABLE "TaskMessage" ADD COLUMN "access" TEXT;
