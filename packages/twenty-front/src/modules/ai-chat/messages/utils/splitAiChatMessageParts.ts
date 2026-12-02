import {
  type ExtendedUIMessagePart,
  isPausingToolPart,
} from 'twenty-shared/ai';

import { isThinkingStepPart } from '@/ai-chat/thinking-steps/utils/isThinkingStepPart';
import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';

export const splitAiChatMessageParts = (
  parts: ExtendedUIMessagePart[],
  shouldRenderStandalone: (part: ExtendedUIMessagePart) => boolean = () =>
    false,
) => {
  const thinkingSteps: ThinkingStepPart[] = [];
  const bodyParts: ExtendedUIMessagePart[] = [];
  let endsWithThinkingStep = false;

  for (const part of parts) {
    if (part.type === 'step-start') {
      endsWithThinkingStep = true;
      continue;
    }

    if (
      isThinkingStepPart(part) &&
      !isPausingToolPart(part) &&
      !shouldRenderStandalone(part)
    ) {
      thinkingSteps.push(part);
      endsWithThinkingStep = true;
    } else {
      bodyParts.push(part);
      endsWithThinkingStep = false;
    }
  }

  return { thinkingSteps, bodyParts, endsWithThinkingStep };
};
