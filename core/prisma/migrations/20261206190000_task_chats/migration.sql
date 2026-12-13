-- CreateTable
CREATE TABLE "TaskChat" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "status" "TaskStatus" NOT NULL DEFAULT 'IDLE',
    "agentSessionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskChat_pkey" PRIMARY KEY ("id")
);

-- Every existing task gets one chat holding its messages and agent session.
INSERT INTO "TaskChat" ("id", "taskId", "number", "status", "agentSessionId", "createdAt")
SELECT 'chat_' || "id", "id", 0, "status", "agentSessionId", "createdAt" FROM "Task";

-- AlterTable
ALTER TABLE "TaskMessage" ADD COLUMN "chatId" TEXT;
UPDATE "TaskMessage" SET "chatId" = 'chat_' || "taskId";
ALTER TABLE "TaskMessage" ALTER COLUMN "chatId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Task" DROP COLUMN "agentSessionId";

-- CreateIndex
CREATE UNIQUE INDEX "TaskChat_taskId_number_key" ON "TaskChat"("taskId", "number");

-- CreateIndex
CREATE INDEX "TaskMessage_chatId_createdAt_idx" ON "TaskMessage"("chatId", "createdAt");

-- AddForeignKey
ALTER TABLE "TaskChat" ADD CONSTRAINT "TaskChat_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskMessage" ADD CONSTRAINT "TaskMessage_chatId_fkey" FOREIGN KEY ("chatId") REFERENCES "TaskChat"("id") ON DELETE CASCADE ON UPDATE CASCADE;
