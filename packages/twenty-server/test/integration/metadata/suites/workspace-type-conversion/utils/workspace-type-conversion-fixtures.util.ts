import { randomUUID } from 'node:crypto';

const query = async <TRow>(
  sql: string,
  params: unknown[] = [],
): Promise<TRow[]> => global.testDataSource.query(sql, params);

export const deactivatePrefilledWorkflows = async (
  workspaceId: string,
): Promise<void> => {
  await query(
    `UPDATE core."workflowVersion" SET status = 'DEACTIVATED'
     WHERE "workspaceId" = $1 AND status = 'ACTIVE'`,
    [workspaceId],
  );
};

export const insertConnectedAccountAndActiveWorkflow = async (
  workspaceId: string,
): Promise<() => Promise<void>> => {
  const [{ userWorkspaceId, applicationId }] = await query<{
    userWorkspaceId: string;
    applicationId: string;
  }>(
    `SELECT "userWorkspace".id AS "userWorkspaceId",
            workspace."workspaceCustomApplicationId" AS "applicationId"
     FROM core."userWorkspace"
     JOIN core.workspace ON workspace.id = "userWorkspace"."workspaceId"
     WHERE "userWorkspace"."workspaceId" = $1
     LIMIT 1`,
    [workspaceId],
  );

  const [connectedAccount] = await query<{ id: string }>(
    `INSERT INTO core."connectedAccount"
       ("workspaceId", handle, provider, "userWorkspaceId")
     VALUES ($1, 'conversion@example.com', 'google', $2)
     RETURNING id`,
    [workspaceId, userWorkspaceId],
  );

  const [workflow] = await query<{ id: string }>(
    `INSERT INTO core.workflow ("workspaceId", "universalIdentifier", "applicationId")
     VALUES ($1, $2, $3)
     RETURNING id`,
    [workspaceId, randomUUID(), applicationId],
  );

  await query(
    `INSERT INTO core."workflowVersion"
       ("workspaceId", "universalIdentifier", "applicationId", "coreWorkflowId", status)
     VALUES ($1, $2, $3, $4, 'ACTIVE')`,
    [workspaceId, randomUUID(), applicationId, workflow.id],
  );

  return async () => {
    await query(`DELETE FROM core.workflow WHERE id = $1`, [workflow.id]);
    await query(`DELETE FROM core."connectedAccount" WHERE id = $1`, [
      connectedAccount.id,
    ]);
  };
};

export const findWorkspaceTypeAndDefaultRole = async (
  workspaceId: string,
): Promise<{ type: string; defaultRoleUniversalIdentifier: string }> => {
  const [row] = await query<{
    type: string;
    defaultRoleUniversalIdentifier: string;
  }>(
    `SELECT workspace.type, role."universalIdentifier" AS "defaultRoleUniversalIdentifier"
     FROM core.workspace
     JOIN core.role ON role.id = workspace."defaultRoleId"
     WHERE workspace.id = $1`,
    [workspaceId],
  );

  return row;
};

export const findMemberRoleUniversalIdentifiers = async (
  workspaceId: string,
): Promise<string[]> => {
  const rows = await query<{ universalIdentifier: string }>(
    `SELECT role."universalIdentifier"
     FROM core."roleTarget"
     JOIN core.role ON role.id = "roleTarget"."roleId"
     WHERE "roleTarget"."workspaceId" = $1
       AND "roleTarget"."userWorkspaceId" IS NOT NULL
       AND "roleTarget"."isSystemSideEffect" = false`,
    [workspaceId],
  );

  return rows.map(({ universalIdentifier }) => universalIdentifier);
};

export const findRoleIdByUniversalIdentifier = async ({
  workspaceId,
  universalIdentifier,
}: {
  workspaceId: string;
  universalIdentifier: string;
}): Promise<string | undefined> => {
  const [row] = await query<{ id: string }>(
    `SELECT id FROM core.role
     WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
    [workspaceId, universalIdentifier],
  );

  return row?.id;
};

export const countActiveApiKeys = async (
  workspaceId: string,
): Promise<number> => {
  const [{ count }] = await query<{ count: number }>(
    `SELECT count(*)::int AS count FROM core."apiKey"
     WHERE "workspaceId" = $1 AND "revokedAt" IS NULL`,
    [workspaceId],
  );

  return count;
};
