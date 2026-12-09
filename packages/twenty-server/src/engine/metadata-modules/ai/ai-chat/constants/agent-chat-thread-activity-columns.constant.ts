import { type AgentChatThreadActivity } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-activity.type';

export const AGENT_CHAT_THREAD_ACTIVITY_COLUMNS: (keyof AgentChatThreadActivity)[] =
  [
    'lastActivityAt',
    'updatedAt',
    'lastMessageText',
    'lastMessageSenderWorkspaceMemberId',
    'writerWorkspaceMemberIds',
    'pendingQuestionMessageId',
  ];
