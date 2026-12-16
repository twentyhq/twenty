import { type InboxWebPushEvent } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-web-push-event.type';

export const getInboxWebPushDeduplicationId = ({
  threadId,
  event,
}: {
  threadId: string;
  event: InboxWebPushEvent;
}): string =>
  event.kind === 'MESSAGE'
    ? `agent-chat-web-push-${threadId}-${event.lastActivityAt}`
    : `agent-chat-web-push-assignment-${threadId}-${event.assigneeWorkspaceMemberId}-${event.assignedAt}`;
