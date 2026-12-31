import { type EntityManager } from 'typeorm';

// These references live in JSON, so no foreign key leads to them
export const findApplicationIdsUsedByAutomations = async ({
  entityManager,
  applicationIds,
  workspaceId,
}: {
  entityManager: EntityManager;
  applicationIds: string[];
  workspaceId: string;
}): Promise<Set<string>> => {
  const rows: { applicationId: string }[] = await entityManager.query(
    `SELECT "limit"->>'applicationId' AS "applicationId"
     FROM core."workflow" AS "workflow"
     CROSS JOIN jsonb_array_elements("workflow"."runAs"->'limits') AS "limit"
     WHERE "workflow"."workspaceId" = $1
       AND "limit"->>'type' = 'application'
       AND "limit"->>'applicationId' = ANY($2)
     UNION
     SELECT "trigger"."targetSettings"->>'applicationId' AS "applicationId"
     FROM core."trigger" AS "trigger"
     WHERE "trigger"."workspaceId" = $1
       AND "trigger"."inboxThreadId" IS NOT NULL
       AND "trigger"."targetSettings"->>'applicationId' = ANY($2)`,
    [workspaceId, applicationIds],
  );

  return new Set(rows.map(({ applicationId }) => applicationId));
};
