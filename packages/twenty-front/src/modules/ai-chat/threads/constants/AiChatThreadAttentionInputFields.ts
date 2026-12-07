import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';

export const AI_CHAT_THREAD_ATTENTION_INPUT_FIELDS = [
  'lastActivityAt',
  'assigneeId',
  'workspaceMemberId',
  'pendingQuestionMessageId',
  'channelId',
  'channelArchivedAt',
  'channelSnoozedUntil',
  'deletedAt',
] as const satisfies (keyof AiChatThreadRecord)[];
