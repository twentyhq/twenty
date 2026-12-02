import { getToolName, isToolUIPart } from 'ai';
import {
  type ExtendedUIMessagePart,
  isNoReplyToolPart,
  isSucceededCompleteWorkspaceSetupToolPart,
} from 'twenty-shared/ai';
import { splitAiChatMessageParts } from '@/ai-chat/messages/utils/splitAiChatMessageParts';
import { isHiddenReasoningPart } from '@/ai-chat/thinking-steps/utils/isHiddenReasoningPart';
import { useFrontComponentIdByToolName } from '@/ai-chat/tool-calls/hooks/useFrontComponentIdByToolName';
import { shouldToolPartRenderStandalone } from '@/ai-chat/tool-calls/utils/shouldToolPartRenderStandalone';
import { isHiddenCompleteWorkspaceSetupToolPart } from '@/ai-chat/workspace-setup/utils/isHiddenCompleteWorkspaceSetupToolPart';
import { unwrapToolInput } from '@/ai/utils/tool-display/unwrapToolInput';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export type AiChatMessageDisplayParts = ReturnType<
  typeof splitAiChatMessageParts
> & {
  latestThinkingSteps: ReturnType<
    typeof splitAiChatMessageParts
  >['thinkingSteps'];
  frontComponentIdByToolName: Map<string, string>;
  hasSucceededCompleteWorkspaceSetupToolPart: boolean;
  hasHiddenReasoning: boolean;
};

export const useSplitAiChatMessageParts = () => {
  const frontComponentIdByToolName = useFrontComponentIdByToolName();
  const isFrontComponentPreviewEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_COMPONENT_BUILDER_ENABLED,
  );

  return (messageParts: ExtendedUIMessagePart[]): AiChatMessageDisplayParts => {
    const hasCodeExecutionData = messageParts.some(
      (part) => part.type === 'data-code-execution',
    );
    const hasSucceededCompleteWorkspaceSetupToolPart = messageParts.some(
      isSucceededCompleteWorkspaceSetupToolPart,
    );
    const filteredParts = messageParts.filter(
      (part) =>
        part.type !== 'data-thread-title' &&
        !isHiddenReasoningPart(part) &&
        !isHiddenCompleteWorkspaceSetupToolPart(part) &&
        !isNoReplyToolPart(part) &&
        !(
          hasCodeExecutionData &&
          isToolUIPart(part) &&
          unwrapToolInput({ input: part.input, toolName: getToolName(part) })
            .toolName === 'code_interpreter'
        ),
    );
    const { thinkingSteps, bodyParts, endsWithThinkingStep } =
      splitAiChatMessageParts(
        filteredParts,
        (part) =>
          isToolUIPart(part) &&
          shouldToolPartRenderStandalone({
            toolPart: part,
            frontComponentId: frontComponentIdByToolName.get(
              unwrapToolInput({
                input: part.input,
                toolName: getToolName(part),
              }).toolName,
            ),
            isFrontComponentPreviewEnabled,
          }),
      );
    return {
      latestThinkingSteps: thinkingSteps,
      thinkingSteps,
      bodyParts,
      endsWithThinkingStep,
      frontComponentIdByToolName,
      hasSucceededCompleteWorkspaceSetupToolPart,
      hasHiddenReasoning: messageParts.some(isHiddenReasoningPart),
    };
  };
};
