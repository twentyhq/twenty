import { AgentChatThreadConversationType } from 'twenty-shared/ai';

import { AgentChatInboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-action.enum';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';

export const isAgentChatInboxActionApplicableToThread = ({
  action,
  thread,
  workspaceMemberId,
}: {
  action: AgentChatInboxAction;
  thread: Pick<
    AgentChatThreadWorkspaceEntity,
    'conversationType' | 'assigneeId'
  >;
  workspaceMemberId: string;
}): boolean => {
  const isDirectMessage =
    thread.conversationType === AgentChatThreadConversationType.DIRECT_MESSAGE;

  switch (action) {
    case AgentChatInboxAction.SUBSCRIBE:
      return !isDirectMessage;
    case AgentChatInboxAction.UNSUBSCRIBE:
      return !isDirectMessage && thread.assigneeId !== workspaceMemberId;
    default:
      return true;
  }
};
