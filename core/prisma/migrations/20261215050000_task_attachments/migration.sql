-- Files sent with a prompt.
CREATE TABLE "TaskAttachment" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskAttachment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TaskAttachment_messageId_idx" ON "TaskAttachment"("messageId");

ALTER TABLE "TaskAttachment" ADD CONSTRAINT "TaskAttachment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "TaskMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
