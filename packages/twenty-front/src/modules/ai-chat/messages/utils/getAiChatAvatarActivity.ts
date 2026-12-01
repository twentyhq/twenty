import { isToolUIPart } from 'ai';
import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

import { isThinkingStepPartActive } from '@/ai-chat/thinking-steps/utils/isThinkingStepPartActive';

export const getAiChatAvatarActivity = ({
  parts,
  isStreaming,
  isHovered,
}: {
  parts: ExtendedUIMessagePart[];
  isStreaming: boolean;
  isHovered: boolean;
}) => {
  if (!isStreaming) {
    return isHovered ? 'idle' : 'static';
  }

  if (
    parts.some(
      (part) =>
        (isToolUIPart(part) && isThinkingStepPartActive(part, isStreaming)) ||
        (part.type === 'data-code-execution' &&
          (part.data.state === 'pending' || part.data.state === 'running')),
    )
  ) {
    return 'working';
  }

  return parts.some(
    (part) => part.type === 'text' && part.state === 'streaming',
  )
    ? 'static'
    : 'thinking';
};
