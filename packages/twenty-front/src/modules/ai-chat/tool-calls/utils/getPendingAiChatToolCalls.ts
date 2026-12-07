import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';
import { parsePendingToolCall } from '@/ai-chat/tool-calls/utils/parsePendingToolCall';

export const getPendingAiChatToolCalls = (
  messages: ExtendedUIMessage[],
): AiChatPendingToolCall[] =>
  messages
    .flatMap((message) => message.parts.map(parsePendingToolCall))
    .filter(isDefined);
