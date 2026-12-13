-- Environments, tasks and sandboxes can hold several repos. Existing rows
-- carry their one repo over.

-- Environment: repoFullName + baseBranch → repos
ALTER TABLE "Environment" ADD COLUMN "repos" JSONB;
UPDATE "Environment"
SET "repos" = jsonb_build_array(jsonb_build_object('fullName', "repoFullName", 'baseBranch', "baseBranch"));
ALTER TABLE "Environment" ALTER COLUMN "repos" SET NOT NULL;
ALTER TABLE "Environment" DROP COLUMN "baseBranch",
DROP COLUMN "repoFullName";

-- Sandbox: the one clone's fields → repos
ALTER TABLE "Sandbox" ADD COLUMN "repos" JSONB;
UPDATE "Sandbox"
SET "repos" = jsonb_build_array(jsonb_build_object(
  'fullName', "repoFullName",
  'baseBranch', "repoBaseBranch",
  'branch', "repoBranch",
  'path', "repoPath",
  'pullRequestUrl', "pullRequestUrl"
))
WHERE "repoFullName" IS NOT NULL AND "repoBaseBranch" IS NOT NULL AND "repoBranch" IS NOT NULL AND "repoPath" IS NOT NULL;
ALTER TABLE "Sandbox" DROP COLUMN "pullRequestUrl",
DROP COLUMN "repoBaseBranch",
DROP COLUMN "repoBranch",
DROP COLUMN "repoFullName";

-- Task: older tasks keep just repoFullName (repos stays null).
ALTER TABLE "Task" ADD COLUMN "repos" JSONB;
