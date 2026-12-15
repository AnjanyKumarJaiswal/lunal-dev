-- Env vars for one repo each, written to a .env file in its folder (encrypted JSON).
ALTER TABLE "Environment" ADD COLUMN "repoEnvVars" TEXT;
