-- The terminals open when a task's work was saved, opened again with it.
ALTER TABLE "Task" ADD COLUMN "savedTerminals" JSONB;

-- An environment's start script: run in a terminal each time a sandbox starts.
ALTER TABLE "Environment" ADD COLUMN "startScript" TEXT NOT NULL DEFAULT '';
