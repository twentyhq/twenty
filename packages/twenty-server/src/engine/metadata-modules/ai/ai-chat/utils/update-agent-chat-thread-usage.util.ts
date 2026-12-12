import { buildInboxThreadActivityValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-activity-values.util';
import { AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import { type AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';

type ThreadUsageUpdate = {
  contextWindowTokens: number | null;
  conversationSize: number;
  pendingQuestionMessageId: string | null;
};

export const updateAgentChatThreadUsage = async ({
  repository,
  workspaceId,
  threadId,
  streamId,
  usage,
  lastMessageText,
  shouldRecordActivity,
}: {
  repository: AgentHistoryRepository<AgentChatThreadWorkspaceEntity>;
  workspaceId: string;
  threadId: string;
  streamId: string;
  usage: ThreadUsageUpdate;
  lastMessageText: string | null;
  shouldRecordActivity: boolean;
}): Promise<{ affected: number }> =>
  repository.update(
    workspaceId,
    { id: threadId, activeStreamId: streamId },
    {
      ...usage,
      ...(shouldRecordActivity
        ? buildInboxThreadActivityValues({ text: lastMessageText })
        : {}),
    },
  );
