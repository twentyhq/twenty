import { AI_CHAT_THREAD_ATTENTION_INPUT_FIELDS } from '@/ai-chat/threads/constants/AiChatThreadAttentionInputFields';
import { type AiChatThreadUpdate } from '@/ai-chat/threads/types/AiChatThreadUpdate';

export const isAiChatThreadAttentionInputUpdate = (
  update: AiChatThreadUpdate,
) => AI_CHAT_THREAD_ATTENTION_INPUT_FIELDS.some((field) => field in update);
