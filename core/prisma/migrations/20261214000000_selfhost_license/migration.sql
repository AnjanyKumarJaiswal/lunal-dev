-- The Self-host license, bought once through Polar.
ALTER TABLE "User" ADD COLUMN "polarCustomerId" TEXT;
ALTER TABLE "User" ADD COLUMN "selfHostLicensedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "selfHostOrderId" TEXT;
CREATE UNIQUE INDEX "User_polarCustomerId_key" ON "User"("polarCustomerId");
CREATE UNIQUE INDEX "User_selfHostOrderId_key" ON "User"("selfHostOrderId");
