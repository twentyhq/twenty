import { type DynamicToolUIPart, type ToolUIPart } from 'ai';

import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';

export type AiChatToolCallRequest =
  | {
      status: 'pending';
      toolCallId: string;
      pendingToolCall: AiChatPendingToolCall;
    }
  | {
      status: 'answered';
      toolCallId: string;
      toolPart: ToolUIPart | DynamicToolUIPart;
    };
