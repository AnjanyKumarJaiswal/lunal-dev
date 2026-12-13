-- Chats get titles now. Existing ones: the first chat takes its task's title,
-- the others the first line of their first message.
UPDATE "TaskChat" c
SET "title" = t."title"
FROM "Task" t
WHERE c."taskId" = t."id" AND c."number" = 0 AND c."title" IS NULL;

UPDATE "TaskChat" c
SET "title" = CASE WHEN length(f.line) > 80 THEN left(f.line, 79) || '…' ELSE f.line END
FROM (
  SELECT DISTINCT ON (m."chatId") m."chatId", btrim(split_part(btrim(m."content"), E'\n', 1)) AS line
  FROM "TaskMessage" m
  WHERE m."role" = 'USER' AND m."chatId" IS NOT NULL
  ORDER BY m."chatId", m."createdAt" ASC
) f
WHERE c."id" = f."chatId" AND c."title" IS NULL AND f.line <> '';
