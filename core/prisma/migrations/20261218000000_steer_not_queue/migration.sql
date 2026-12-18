-- A message sent while a chat runs now steers that run: nothing waits in line.
-- Prompts still waiting never reached the agent; they go with the queue.
DELETE FROM "TaskMessage" WHERE "status" = 'QUEUED';
ALTER TABLE "TaskMessage" DROP COLUMN "access";

ALTER TYPE "MessageStatus" RENAME TO "MessageStatus_old";
CREATE TYPE "MessageStatus" AS ENUM ('RUNNING', 'DONE', 'FAILED');
ALTER TABLE "TaskMessage" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "TaskMessage" ALTER COLUMN "status" TYPE "MessageStatus" USING ("status"::text::"MessageStatus");
ALTER TABLE "TaskMessage" ALTER COLUMN "status" SET DEFAULT 'DONE';
DROP TYPE "MessageStatus_old";
