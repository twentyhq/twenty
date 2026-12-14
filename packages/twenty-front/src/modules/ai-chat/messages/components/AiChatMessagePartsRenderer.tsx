import { type AiChatMessageDisplayParts } from '@/ai-chat/messages/types/AiChatMessageDisplayParts';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isPausingToolPart } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { isToolUIPart } from 'ai';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatFadeIn } from '@/ai-chat/components/AiChatFadeIn';
import { AiChatMessagePartRenderer } from '@/ai-chat/messages/components/AiChatMessagePartRenderer';
import { AiChatThinkingPlaceholder } from '@/ai-chat/messages/components/AiChatThinkingPlaceholder';
import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';
import { ThinkingStepsDisplay } from '@/ai-chat/thinking-steps/components/ThinkingStepsDisplay';
import { ThinkingStepsStatus } from '@/ai-chat/thinking-steps/components/ThinkingStepsStatus';
import { THINKING_STEPS_THINKING_LABEL_KEY } from '@/ai-chat/thinking-steps/constants/ThinkingStepsThinkingLabelKey';

const StyledMessagePartsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledAuthorHeaderContainer = styled.div`
  margin-bottom: calc(-1 * ${themeCssVariables.spacing[2]});
  min-width: 0;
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
  const { t } = useLingui();
  const {
    bodyParts,
    thinkingSteps,
    endsWithThinkingStep,
    frontComponentIdByToolName,
    hasHiddenReasoning,
    hasSucceededCompleteWorkspaceSetupToolPart,
  } = parts;
  const isAwaitingFirstStep =
    !isNonEmptyArray(thinkingSteps) &&
    (!isNonEmptyArray(bodyParts) || endsWithThinkingStep) &&
    isActivityStreaming &&
    !hasError &&
    !shouldHideThinkingSteps &&
    !hasSucceededCompleteWorkspaceSetupToolPart;
  const shouldShowThinkingSteps =
    !isActivityInPreviousHeader &&
    (isAwaitingFirstStep ||
      (isNonEmptyArray(thinkingSteps) &&
        (!shouldHideThinkingSteps ||
          (!isActivityStreaming && !isNonEmptyArray(bodyParts)))));

  if (!shouldShowThinkingSteps && !isNonEmptyArray(bodyParts) && !hasError) {
    const hasOnlyHiddenReasoning = !isActivityStreaming && hasHiddenReasoning;

    if (
      isActivityInPreviousHeader ||
      hasSucceededCompleteWorkspaceSetupToolPart ||
      hasOnlyHiddenReasoning
    ) {
      return renderAuthorHeader?.({ isWorking: false }) ?? null;
    }

    return isDefined(renderAuthorHeader) ? (
      renderAuthorHeader({
        isWorking: true,
        status: (
          <ThinkingStepsStatus
            labelKey={THINKING_STEPS_THINKING_LABEL_KEY}
            label={t`Thinking`}
          />
        ),
      })
    ) : (
      <AiChatThinkingPlaceholder />
    );
  }

  const renderAuthorHeaderInParts: RenderAiChatAuthorHeader | undefined =
    isDefined(renderAuthorHeader)
      ? (authorHeaderOptions) => (
          <StyledAuthorHeaderContainer>
            {renderAuthorHeader(authorHeaderOptions)}
          </StyledAuthorHeaderContainer>
        )
      : undefined;

  return (
    <div>
      <StyledMessagePartsContainer data-replay-ignore-mutations="true">
        {shouldShowThinkingSteps ? (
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
            renderAuthorHeader={renderAuthorHeaderInParts}
          />
        ) : (
          renderAuthorHeaderInParts?.({ isWorking: false })
        )}
        {bodyParts.map((part, index) => (
          <AiChatFadeIn
            key={isToolUIPart(part) ? part.toolCallId : index}
            isAnimated={
              isLastMessageStreaming &&
              (index > 0 ||
                shouldShowThinkingSteps ||
                isDefined(renderAuthorHeader))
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
