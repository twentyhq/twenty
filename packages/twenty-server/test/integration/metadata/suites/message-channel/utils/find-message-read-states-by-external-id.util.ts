import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

export const findMessageReadStatesByExternalId = async (
  messageChannelId: string,
): Promise<Record<string, boolean>> => {
  const rows: { messageExternalId: string; isRead: boolean }[] =
    await globalThis.testDataSource.query(
      `SELECT "messageExternalId", "isRead"
         FROM "${getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)}"."messageChannelMessageAssociation"
        WHERE "messageChannelId" = $1`,
      [messageChannelId],
    );

  return Object.fromEntries(
    rows.map(({ messageExternalId, isRead }) => [messageExternalId, isRead]),
  );
};
