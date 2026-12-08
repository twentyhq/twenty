import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';

export type AiChatMessageDisplayParts = {
  thinkingSteps: ThinkingStepPart[];
  latestThinkingSteps?: ThinkingStepPart[];
  bodyParts: ExtendedUIMessagePart[];
  endsWithThinkingStep: boolean;
  frontComponentIdByToolName: Map<string, string>;
  hasSucceededCompleteWorkspaceSetupToolPart: boolean;
  hasHiddenReasoning: boolean;
};
