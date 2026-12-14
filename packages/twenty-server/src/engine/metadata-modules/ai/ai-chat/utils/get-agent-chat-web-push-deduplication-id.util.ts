import { type AgentChatWebPushEvent } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-web-push-event.type';

export const getAgentChatWebPushDeduplicationId = ({
  threadId,
  event,
}: {
  threadId: string;
  event: AgentChatWebPushEvent;
}): string =>
  event.kind === 'MESSAGE'
    ? `agent-chat-web-push-${threadId}-${event.lastActivityAt}`
    : `agent-chat-web-push-assignment-${threadId}-${event.assigneeWorkspaceMemberId}-${event.assignedAt}`;
