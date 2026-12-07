import { INBOX_OBJECT_NAMES_BY_LEGACY_NAME } from 'twenty-shared/ai';

import { type AgentHistoryObjectName } from 'src/engine/metadata-modules/ai/ai-history/types/agent-history-object-name.type';
import { getWorkspaceAgentHistoryTable } from 'src/engine/metadata-modules/ai/ai-history/utils/get-workspace-agent-history-table.util';
import { IS_PRIVATE_COLUMN_NAME } from 'src/engine/permissions/private-record/constants/is-private-column-name.constant';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';

// TODO(@charlesBochet): remove with the agent-chat:switch-to-rules command once every workspace reaches chats through access rules
export const findAgentChatRecordIdsByPrivacy = async ({
  workspaceId,
  threadIds,
  objectName,
  isPrivate,
  transactionScope,
}: {
  workspaceId: string;
  threadIds: string[];
  objectName: AgentHistoryObjectName | 'agentChatThreadParticipant';
  isPrivate: boolean;
  transactionScope: Pick<RecordPermissionTransactionScope, 'executeRawQuery'>;
}): Promise<string[]> => {
  const table = getWorkspaceAgentHistoryTable(workspaceId);
  const messageTable = table(INBOX_OBJECT_NAMES_BY_LEGACY_NAME.agentMessage);
  const threadCondition = {
    agentChatThread: 'record.id = ANY($1::uuid[])',
    agentChatThreadParticipant: 'record."threadId" = ANY($1::uuid[])',
    agentTurn: 'record."threadId" = ANY($1::uuid[])',
    agentMessage: 'record."threadId" = ANY($1::uuid[])',
    agentMessagePart: `record."messageId" IN (SELECT id FROM ${messageTable} WHERE "threadId" = ANY($1::uuid[]))`,
  }[objectName];

  const records = await transactionScope.executeRawQuery(
    `SELECT record.id FROM ${table(INBOX_OBJECT_NAMES_BY_LEGACY_NAME[objectName])} record
     WHERE ${threadCondition} AND record."${IS_PRIVATE_COLUMN_NAME}" = $2`,
    [threadIds, isPrivate],
  );

  return records.map(({ id }) => String(id));
};
