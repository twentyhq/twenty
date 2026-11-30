import { isDefined } from 'twenty-shared/utils';

import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const WORKSPACE_SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

export const deleteAppMessages = async (applicationId: string) => {
  const messages: { id: string; messageThreadId: string | null }[] =
    await globalThis.testDataSource.query(
      `SELECT id, "messageThreadId" FROM "${WORKSPACE_SCHEMA}"."message"
         WHERE "headerMessageId" LIKE $1`,
      [`app:${applicationId}:%`],
    );
  const messageIds = messages.map(({ id }) => id);
  const messageThreadIds = [
    ...new Set(
      messages.map(({ messageThreadId }) => messageThreadId).filter(isDefined),
    ),
  ];

  for (const table of [
    'messageChannelMessageAssociation',
    'messageParticipant',
  ]) {
    await globalThis.testDataSource.query(
      `DELETE FROM "${WORKSPACE_SCHEMA}"."${table}" WHERE "messageId" = ANY($1)`,
      [messageIds],
    );
  }

  await globalThis.testDataSource.query(
    `DELETE FROM "${WORKSPACE_SCHEMA}"."message" WHERE id = ANY($1)`,
    [messageIds],
  );
  await globalThis.testDataSource.query(
    `DELETE FROM "${WORKSPACE_SCHEMA}"."messageThreadTarget" WHERE "messageThreadId" = ANY($1)`,
    [messageThreadIds],
  );
  await globalThis.testDataSource.query(
    `DELETE FROM "${WORKSPACE_SCHEMA}"."messageThread" WHERE id = ANY($1)`,
    [messageThreadIds],
  );
};
