import { isNonEmptyArray } from 'twenty-shared/utils';

import { type AiChatMessageDisplayParts } from '@/ai-chat/messages/types/AiChatMessageDisplayParts';

export const mergeAiChatContinuationDisplayParts = ({
  displayParts,
  continuationDisplayParts,
}: {
  displayParts: AiChatMessageDisplayParts;
  continuationDisplayParts: AiChatMessageDisplayParts[];
}): AiChatMessageDisplayParts =>
  continuationDisplayParts.reduce<AiChatMessageDisplayParts>(
    (mergedDisplayParts, continuation) => ({
      ...mergedDisplayParts,
      thinkingSteps: [
        ...mergedDisplayParts.thinkingSteps,
        ...continuation.thinkingSteps,
      ],
      latestThinkingSteps: continuation.thinkingSteps,
      hasSucceededCompleteWorkspaceSetupToolPart:
        mergedDisplayParts.hasSucceededCompleteWorkspaceSetupToolPart ||
        continuation.hasSucceededCompleteWorkspaceSetupToolPart,
      hasHiddenReasoning:
        mergedDisplayParts.hasHiddenReasoning ||
        continuation.hasHiddenReasoning,
      endsWithThinkingStep:
        continuation.endsWithThinkingStep ||
        (!isNonEmptyArray(continuation.bodyParts) &&
          !isNonEmptyArray(continuation.thinkingSteps) &&
          !continuation.hasSucceededCompleteWorkspaceSetupToolPart),
    }),
    displayParts,
  );
