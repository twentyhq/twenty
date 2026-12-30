import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

type InboxChannelRolePair = { channelId: string; roleId: string };

export const readInboxChannelRolePairs = async (): Promise<{
  inboxChannelRoles: InboxChannelRolePair[];
  rolePermissionFlags: InboxChannelRolePair[];
}> => {
  const [inboxChannelRoles, rolePermissionFlags] = await Promise.all([
    global.testDataSource.query(
      `SELECT "channelId", "roleId" FROM core."inboxChannelRole" WHERE "workspaceId" = $1 ORDER BY 1, 2`,
      [SEED_APPLE_WORKSPACE_ID],
    ),
    global.testDataSource.query(
      `SELECT "inboxChannelId" AS "channelId", "roleId" FROM core."rolePermissionFlag" WHERE "workspaceId" = $1 AND "inboxChannelId" IS NOT NULL ORDER BY 1, 2`,
      [SEED_APPLE_WORKSPACE_ID],
    ),
  ]);

  return { inboxChannelRoles, rolePermissionFlags };
};
