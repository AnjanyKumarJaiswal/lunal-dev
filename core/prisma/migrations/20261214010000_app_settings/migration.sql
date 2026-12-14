-- App-wide values the admin dashboard changes.
CREATE TABLE "AppSetting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AppSetting_pkey" PRIMARY KEY ("key")
);

-- The Self-host plan's crossed-out price, in cents.
INSERT INTO "AppSetting" ("key", "value", "updatedAt") VALUES ('selfhost.originalCents', '4999', NOW());
