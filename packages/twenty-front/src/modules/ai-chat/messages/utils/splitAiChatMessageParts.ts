import {
  type ExtendedUIMessagePart,
  isPausingToolPart,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { isThinkingStepPart } from '@/ai-chat/thinking-steps/utils/isThinkingStepPart';
import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';

export const splitAiChatMessageParts = ({
  parts,
  shouldRenderStandalone = () => false,
}: {
  parts: ExtendedUIMessagePart[];
  shouldRenderStandalone?: (part: ExtendedUIMessagePart) => boolean;
}) => {
  const isThinkingStep = (
    part: ExtendedUIMessagePart,
  ): part is ThinkingStepPart =>
    isThinkingStepPart(part) &&
    !isPausingToolPart(part) &&
    !shouldRenderStandalone(part);

  const thinkingSteps = parts.filter(isThinkingStep);
  const bodyParts: ExtendedUIMessagePart[] = parts.filter(
    (part) => part.type !== 'step-start' && !isThinkingStep(part),
  );
  const lastPart = parts.at(-1);
  const endsWithThinkingStep =
    isDefined(lastPart) &&
    (lastPart.type === 'step-start' || isThinkingStep(lastPart));

  return { thinkingSteps, bodyParts, endsWithThinkingStep };
};
