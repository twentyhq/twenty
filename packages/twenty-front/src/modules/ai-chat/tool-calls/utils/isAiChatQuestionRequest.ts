import { getToolName } from 'ai';
import { ASK_QUESTION_TOOL_NAME } from 'twenty-shared/ai';

import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

export const isAiChatQuestionRequest = (request: AiChatToolCallRequest) =>
  request.status === 'pending'
    ? request.pendingToolCall.kind === 'question'
    : getToolName(request.toolPart) === ASK_QUESTION_TOOL_NAME;
