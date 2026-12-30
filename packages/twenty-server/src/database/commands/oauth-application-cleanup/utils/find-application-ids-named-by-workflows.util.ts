import { type EntityManager } from 'typeorm';

export const findApplicationIdsNamedByWorkflows = async ({
  entityManager,
  applicationIds,
  workspaceId,
}: {
  entityManager: EntityManager;
  applicationIds: string[];
  workspaceId: string;
}): Promise<Set<string>> => {
  const rows: { applicationId: string }[] = await entityManager.query(
    `SELECT DISTINCT "limit"->>'applicationId' AS "applicationId"
     FROM core."workflow" AS "workflow"
     CROSS JOIN jsonb_array_elements("workflow"."runAs"->'limits') AS "limit"
     WHERE "workflow"."workspaceId" = $1
       AND "limit"->>'type' = 'application'
       AND "limit"->>'applicationId' = ANY($2)`,
    [workspaceId, applicationIds],
  );

  return new Set(rows.map(({ applicationId }) => applicationId));
};
