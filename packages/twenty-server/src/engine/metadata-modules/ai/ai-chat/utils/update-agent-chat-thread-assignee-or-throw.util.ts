import { throwAgentChatThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-thread-not-found.util';
import { type AgentHistoryStorageContext } from 'src/engine/metadata-modules/ai/ai-history/services/agent-history-workspace-storage.service';

export const updateAgentChatThreadAssigneeOrThrow = async ({
  manager,
  table,
  threadId,
  assigneeWorkspaceMemberId,
}: Pick<AgentHistoryStorageContext, 'manager' | 'table'> & {
  threadId: string;
  assigneeWorkspaceMemberId: string | null;
}): Promise<void> => {
  const assignedThreadIds = await manager.query<{ id: string }[]>(
    `WITH assigned_thread AS (
       UPDATE ${table('agentChatThread')}
       SET "assigneeId" = $2::uuid,
         "updatedAt" = now(),
         "writerWorkspaceMemberIds" = CASE
           WHEN $2::uuid IS NULL
             OR $2::uuid = "workspaceMemberId"
             OR $2::uuid::text = ANY(COALESCE("writerWorkspaceMemberIds", '{}'))
           THEN "writerWorkspaceMemberIds"
           ELSE array_append(COALESCE("writerWorkspaceMemberIds", '{}'), $2::uuid::text)
         END
       WHERE id = $1
       RETURNING id
     )
     SELECT id FROM assigned_thread`,
    [threadId, assigneeWorkspaceMemberId],
  );

  if (assignedThreadIds.length !== 1) {
    throwAgentChatThreadNotFound();
  }
};
