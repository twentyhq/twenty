import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type AgentChatThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-access.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

// A member reaches a chat by taking part in it. Joined like a member a chat
// was shared with before: able to open it, without following it
export const setAgentChatThreadParticipation = async ({
  threadId,
  workspaceMemberId,
  isParticipant,
  workspaceId = SEED_APPLE_WORKSPACE_ID,
}: {
  threadId: string;
  workspaceMemberId: string;
  isParticipant: boolean;
  workspaceId?: string;
}) => {
  const schema = getWorkspaceSchemaName(workspaceId);

  await global.testDataSource.query(
    isParticipant
      ? `INSERT INTO "${schema}"."inboxThreadParticipant" ("threadId", "workspaceMemberId", "isSubscribed")
         VALUES ($1, $2, false)
         ON CONFLICT ("threadId", "workspaceMemberId") DO NOTHING`
      : `DELETE FROM "${schema}"."inboxThreadParticipant" WHERE "threadId" = $1 AND "workspaceMemberId" = $2`,
    [threadId, workspaceMemberId],
  );
  await getAppProviderByClassName<AgentChatThreadAccessService>(
    'AgentChatThreadAccessService',
  ).recomputeThreadsAccess({
    workspaceId,
    threadIds: [threadId],
    transactionScope: {
      workspaceId,
      executeRawQuery: (sql, parameters = []) =>
        global.testDataSource.query(sql, parameters),
    },
  });
};
