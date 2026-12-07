import { isToolUIPart } from 'ai';
import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

import { isThinkingStepPartActive } from '@/ai-chat/thinking-steps/utils/isThinkingStepPartActive';

export const getAiChatStreamingAvatarActivity = (
  parts: ExtendedUIMessagePart[],
) => {
  const isStreamingText = parts.some(
    (part) => part.type === 'text' && part.state === 'streaming',
  );
  const hasActiveTool = parts.some(
    (part) =>
      (isToolUIPart(part) && isThinkingStepPartActive(part, true)) ||
      (part.type === 'data-code-execution' &&
        (part.data.state === 'pending' || part.data.state === 'running')),
  );

  return isStreamingText && !hasActiveTool ? 'static' : 'busy';
};
