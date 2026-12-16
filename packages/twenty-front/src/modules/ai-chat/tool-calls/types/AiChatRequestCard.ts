import { type AiChatMessageToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatMessageToolCallRequest';

export type AiChatRequestCard = {
  toolCallId: string;
  status: AiChatMessageToolCallRequest['status'];
  requests: AiChatMessageToolCallRequest[];
};
