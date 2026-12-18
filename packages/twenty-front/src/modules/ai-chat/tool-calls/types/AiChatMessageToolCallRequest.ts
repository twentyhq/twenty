import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

export type AiChatMessageToolCallRequest = AiChatToolCallRequest & {
  messageId: string;
};
