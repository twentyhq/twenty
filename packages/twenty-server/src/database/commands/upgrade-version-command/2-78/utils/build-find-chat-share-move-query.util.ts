// The 2.72 upgrade recorded when it finished. The 2.71 switch command only left
// the flag it set right before moving the shares, hence the margin
export const buildFindChatShareMoveQuery = (): string => `
  WITH started AS (
    SELECT min("createdAt") AS at
    FROM core."rowLevelPermissionRule"
    WHERE "workspaceId" = $1 AND "universalIdentifier" = ANY($2::uuid[])
  )
  SELECT started.at::text AS "startedAt", COALESCE(
    (
      SELECT min(migration."createdAt")
      FROM core."upgradeMigration" migration
      WHERE migration."workspaceId" = $1
        AND migration.name = $3
        AND migration.status = 'completed'
        AND NOT EXISTS (
          SELECT 1 FROM core."upgradeMigration" other
          WHERE other."workspaceId" = $1
            AND other.name <> $3
            AND NOT other."isInitial"
            AND other."createdAt" BETWEEN started.at AND migration."createdAt"
        )
    ),
    (
      SELECT flag."updatedAt" + interval '10 minutes'
      FROM core."featureFlag" flag
      WHERE flag."workspaceId" = $1
        AND flag.key = 'IS_AGENT_CHAT_RULE_ACCESS_ENABLED'
        AND flag.value
    )
  )::text AS "endedAt"
  FROM started`;
