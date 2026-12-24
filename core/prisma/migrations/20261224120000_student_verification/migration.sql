-- Students get the Self-host plan free for a year: until when, and every request for it.
CREATE TYPE "StudentMethod" AS ENUM ('EMAIL', 'DOCUMENT');
CREATE TYPE "StudentStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'REVOKED');

ALTER TABLE "User" ADD COLUMN "studentUntil" TIMESTAMP(3);

CREATE TABLE "StudentVerification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "method" "StudentMethod" NOT NULL,
    "status" "StudentStatus" NOT NULL DEFAULT 'PENDING',
    "school" TEXT NOT NULL,
    "schoolEmail" TEXT,
    "documentKey" TEXT,
    "documentType" TEXT,
    "reason" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentVerification_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "StudentVerification_userId_createdAt_idx" ON "StudentVerification"("userId", "createdAt");
CREATE INDEX "StudentVerification_status_createdAt_idx" ON "StudentVerification"("status", "createdAt");
CREATE INDEX "StudentVerification_schoolEmail_idx" ON "StudentVerification"("schoolEmail");

ALTER TABLE "StudentVerification" ADD CONSTRAINT "StudentVerification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
