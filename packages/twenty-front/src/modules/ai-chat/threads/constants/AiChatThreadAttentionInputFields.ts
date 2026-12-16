import {
  INBOX_ATTENTION_THREAD_CHANNEL_FIELDS,
  INBOX_ATTENTION_THREAD_FIELDS,
} from 'twenty-shared/ai';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';

export const AI_CHAT_THREAD_ATTENTION_INPUT_FIELDS = [
  ...INBOX_ATTENTION_THREAD_FIELDS,
  ...INBOX_ATTENTION_THREAD_CHANNEL_FIELDS,
  'deletedAt',
] as const satisfies (keyof AiChatThreadRecord)[];
