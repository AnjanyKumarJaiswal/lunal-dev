-- Onboarding: where they heard of Lunal, and when they finished it.
ALTER TABLE "User" ADD COLUMN "onboardedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "heardFrom" TEXT;

-- Everyone already here has set up their own way: only new sign-ups go through onboarding.
UPDATE "User" SET "onboardedAt" = NOW();
