import { type AiChatMessageDisplayParts } from '@/ai-chat/messages/hooks/useSplitAiChatMessageParts';
import { styled } from '@linaria/react';
import { isPausingToolPart } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { isToolUIPart } from 'ai';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatFadeIn } from '@/ai-chat/components/AiChatFadeIn';
import { AiChatMessagePartRenderer } from '@/ai-chat/messages/components/AiChatMessagePartRenderer';
import { AiChatThinkingPlaceholder } from '@/ai-chat/messages/components/AiChatThinkingPlaceholder';
import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';
import { ThinkingStepsDisplay } from '@/ai-chat/thinking-steps/components/ThinkingStepsDisplay';

const StyledMessagePartsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

export const AiChatMessagePartsRenderer = ({
  messageId,
  parts,
  isActivityInPreviousHeader = false,
  isLastMessageStreaming,
  isActivityStreaming = isLastMessageStreaming,
  isUserMessage,
  hasError,
  shouldHideThinkingSteps = false,
  workDurationMs,
  renderAuthorHeader,
}: {
  messageId: string;
  parts: AiChatMessageDisplayParts;
  isActivityInPreviousHeader?: boolean;
  isActivityStreaming?: boolean;
  isLastMessageStreaming: boolean;
  isUserMessage?: boolean;
  hasError?: boolean;
  shouldHideThinkingSteps?: boolean;
  workDurationMs?: number | null;
  renderAuthorHeader?: RenderAiChatAuthorHeader;
}) => {
  const {
    bodyParts,
    thinkingSteps,
    endsWithThinkingStep,
    frontComponentIdByToolName,
    hasHiddenReasoning,
    hasSucceededCompleteWorkspaceSetupToolPart,
  } = parts;
  const isAwaitingFirstStep =
    thinkingSteps.length === 0 &&
    (bodyParts.length === 0 || endsWithThinkingStep) &&
    isActivityStreaming &&
    !hasError &&
    !shouldHideThinkingSteps &&
    !hasSucceededCompleteWorkspaceSetupToolPart;
  const showThinkingSteps =
    !isActivityInPreviousHeader &&
    (isAwaitingFirstStep ||
      (thinkingSteps.length > 0 &&
        (!shouldHideThinkingSteps ||
          (!isActivityStreaming && bodyParts.length === 0))));

  if (!showThinkingSteps && bodyParts.length === 0 && !hasError) {
    const hasOnlyHiddenReasoning = !isActivityStreaming && hasHiddenReasoning;

    if (
      isActivityInPreviousHeader ||
      hasSucceededCompleteWorkspaceSetupToolPart ||
      hasOnlyHiddenReasoning
    ) {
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
            latestThinkingSteps={parts.latestThinkingSteps}
            hasToolStep={
              thinkingSteps.some(isToolUIPart) ||
              bodyParts.some(
                (part) => isToolUIPart(part) && !isPausingToolPart(part),
              )
            }
            isLastMessageStreaming={isActivityStreaming}
            isTrailingWhileStreaming={
              isActivityStreaming &&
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
