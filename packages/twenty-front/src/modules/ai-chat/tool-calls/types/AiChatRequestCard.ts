import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

export type AiChatRequestCard = {
  toolCallId: string;
  status: AiChatToolCallRequest['status'];
  requests: (AiChatToolCallRequest & { messageId: string })[];
};
