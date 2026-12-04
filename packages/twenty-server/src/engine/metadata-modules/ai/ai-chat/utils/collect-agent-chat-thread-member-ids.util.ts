import { isDefined } from 'twenty-shared/utils';

import { type AgentChatReplyPolicyThread } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-reply-policy-thread.type';

// members the thread knows about before they get a participant row
export const collectAgentChatThreadMemberIds = ({
  thread,
  senderWorkspaceMemberId,
}: {
  thread: Omit<AgentChatReplyPolicyThread, 'id' | 'pendingQuestionMessageId'>;
  senderWorkspaceMemberId: string | null;
}): string[] => [
  ...new Set(
    [
      thread.workspaceMemberId,
      thread.directMessageFirstWorkspaceMemberId,
      thread.directMessageSecondWorkspaceMemberId,
      ...(thread.writerWorkspaceMemberIds ?? []),
      senderWorkspaceMemberId,
    ].filter(isDefined),
  ),
];
