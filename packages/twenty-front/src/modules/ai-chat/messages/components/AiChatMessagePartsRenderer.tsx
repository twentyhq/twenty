import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { isToolUIPart } from 'ai';
import {
  type ExtendedUIMessagePart,
  isNoReplyToolPart,
  isSucceededCompleteWorkspaceSetupToolPart,
} from 'twenty-shared/ai';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatFadeIn } from '@/ai-chat/components/AiChatFadeIn';
import { AiChatMessagePartRenderer } from '@/ai-chat/messages/components/AiChatMessagePartRenderer';
import { AiChatThinkingPlaceholder } from '@/ai-chat/messages/components/AiChatThinkingPlaceholder';
import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';
import { splitAiChatMessageParts } from '@/ai-chat/messages/utils/splitAiChatMessageParts';
import { ThinkingStepsDisplay } from '@/ai-chat/thinking-steps/components/ThinkingStepsDisplay';
import { isHiddenReasoningPart } from '@/ai-chat/thinking-steps/utils/isHiddenReasoningPart';
import { useFrontComponentIdByToolName } from '@/ai-chat/tool-calls/hooks/useFrontComponentIdByToolName';
import { getEffectiveToolName } from '@/ai-chat/tool-calls/utils/getEffectiveToolName';
import { shouldToolPartRenderStandalone } from '@/ai-chat/tool-calls/utils/shouldToolPartRenderStandalone';
import { isHiddenCompleteWorkspaceSetupToolPart } from '@/ai-chat/workspace-setup/utils/isHiddenCompleteWorkspaceSetupToolPart';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

const StyledMessagePartsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

export const AiChatMessagePartsRenderer = ({
  messageId,
  messageParts,
  isLastMessageStreaming,
  isUserMessage,
  hasError,
  shouldHideThinkingSteps = false,
  workDurationMs,
  renderAuthorHeader,
}: {
  messageId: string;
  messageParts: ExtendedUIMessagePart[];
  isLastMessageStreaming: boolean;
  isUserMessage?: boolean;
  hasError?: boolean;
  shouldHideThinkingSteps?: boolean;
  workDurationMs?: number | null;
  renderAuthorHeader?: RenderAiChatAuthorHeader;
}) => {
  const frontComponentIdByToolName = useFrontComponentIdByToolName();
  const isFrontComponentPreviewEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_COMPONENT_BUILDER_ENABLED,
  );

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
        getEffectiveToolName(part) === 'code_interpreter'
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
            getEffectiveToolName(part),
          ),
          isFrontComponentPreviewEnabled,
        }),
    );
  const isAwaitingFirstStep =
    thinkingSteps.length === 0 &&
    bodyParts.length === 0 &&
    isLastMessageStreaming &&
    !hasError &&
    !shouldHideThinkingSteps &&
    !hasSucceededCompleteWorkspaceSetupToolPart;
  const showThinkingSteps =
    isAwaitingFirstStep ||
    (thinkingSteps.length > 0 &&
      (!shouldHideThinkingSteps ||
        (!isLastMessageStreaming && bodyParts.length === 0)));

  if (!showThinkingSteps && bodyParts.length === 0 && !hasError) {
    const hasOnlyHiddenReasoning =
      !isLastMessageStreaming && messageParts.some(isHiddenReasoningPart);

    if (hasSucceededCompleteWorkspaceSetupToolPart || hasOnlyHiddenReasoning) {
      return renderAuthorHeader?.({ isWorking: false }) ?? null;
    }

    return (
      <AiChatThinkingPlaceholder renderAuthorHeader={renderAuthorHeader} />
    );
  }

  return (
    <div>
      <StyledMessagePartsContainer data-replay-ignore-mutations="true">
        {showThinkingSteps ? (
          <ThinkingStepsDisplay
            messageId={messageId}
            parts={thinkingSteps}
            isLastMessageStreaming={isLastMessageStreaming}
            isTrailingWhileStreaming={
              isLastMessageStreaming &&
              !hasError &&
              (isAwaitingFirstStep || endsWithThinkingStep)
            }
            workDurationMs={workDurationMs}
            renderAuthorHeader={renderAuthorHeader}
          />
        ) : (
          renderAuthorHeader?.({ isWorking: false })
        )}
        {bodyParts.map((part, index) => (
          <AiChatFadeIn
            key={isToolUIPart(part) ? part.toolCallId : index}
            isAnimated={
              isLastMessageStreaming &&
              (index > 0 || showThinkingSteps || isDefined(renderAuthorHeader))
            }
          >
            <AiChatMessagePartRenderer
              part={part}
              frontComponentIdByToolName={frontComponentIdByToolName}
              isStreaming={isLastMessageStreaming}
              isUserMessage={isUserMessage}
            />
          </AiChatFadeIn>
        ))}
      </StyledMessagePartsContainer>
    </div>
  );
};
