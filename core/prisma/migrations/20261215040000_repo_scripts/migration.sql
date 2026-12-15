-- Each repo's own setup and update scripts, run in its folder.
ALTER TABLE "Environment" ADD COLUMN "repoScripts" JSONB;
