import { isDefined } from 'twenty-shared/utils';

import { type AgentChatWebPushEvent } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-web-push-event.type';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';

export const isAgentChatWebPushEventOutdated = ({
  event,
  thread,
}: {
  event: AgentChatWebPushEvent;
  thread: Pick<
    AgentChatThreadWorkspaceEntity,
    'lastActivityAt' | 'assigneeId' | 'pendingQuestionMessageId'
  >;
}): boolean => {
  if (event.kind === 'ASSIGNMENT') {
    return thread.assigneeId !== event.assigneeWorkspaceMemberId;
  }

  if (
    isDefined(event.questionMessageId) &&
    event.questionMessageId === thread.pendingQuestionMessageId
  ) {
    return false;
  }

  return (
    !isDefined(thread.lastActivityAt) ||
    new Date(thread.lastActivityAt).getTime() >
      new Date(event.lastActivityAt).getTime()
  );
};
