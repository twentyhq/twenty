import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

// The API no longer writes inboxChannelRole, which commands from earlier versions read
export const copyChannelPermissionsToInboxChannelRoles =
  async (): Promise<void> => {
    await global.testDataSource.query(
      `INSERT INTO core."inboxChannelRole" ("workspaceId", "universalIdentifier", "applicationId", "channelId", "roleId")
       SELECT "workspaceId", gen_random_uuid(), "applicationId", "inboxChannelId", "roleId"
       FROM core."rolePermissionFlag"
       WHERE "workspaceId" = $1 AND "inboxChannelId" IS NOT NULL
       ON CONFLICT ("channelId", "roleId") DO NOTHING`,
      [SEED_APPLE_WORKSPACE_ID],
    );
  };
