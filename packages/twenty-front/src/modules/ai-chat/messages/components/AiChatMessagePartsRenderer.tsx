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
import { type AiChatMessageRenderItem } from '@/ai-chat/messages/types/AiChatMessageRenderItem';
import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';
import { groupContiguousThinkingStepParts } from '@/ai-chat/messages/utils/groupContiguousThinkingStepParts';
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
  const groupedRenderItems = groupContiguousThinkingStepParts(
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
  const renderItemsWithoutThinkingSteps = groupedRenderItems.filter(
    (renderItem) => renderItem.type !== 'thinking-steps',
  );
  const visibleRenderItems =
    shouldHideThinkingSteps &&
    (isLastMessageStreaming || renderItemsWithoutThinkingSteps.length > 0)
      ? renderItemsWithoutThinkingSteps
      : groupedRenderItems;
  const isAwaitingFirstStep =
    visibleRenderItems.length === 0 &&
    isLastMessageStreaming &&
    !hasError &&
    !shouldHideThinkingSteps &&
    !hasSucceededCompleteWorkspaceSetupToolPart;
  const renderItems: AiChatMessageRenderItem[] = isAwaitingFirstStep
    ? [{ type: 'thinking-steps', parts: [] }]
    : visibleRenderItems;

  const lastRenderItemIndex = renderItems.length - 1;
  const firstThinkingStepsRenderItemIndex = renderItems.findIndex(
    (renderItem) => renderItem.type === 'thinking-steps',
  );
  const hasSeveralThinkingGroups =
    renderItems.filter((renderItem) => renderItem.type === 'thinking-steps')
      .length > 1;

  if (!renderItems.length && !hasError) {
    const hasOnlyHiddenReasoning =
      !isLastMessageStreaming && messageParts.some(isHiddenReasoningPart);

    if (hasSucceededCompleteWorkspaceSetupToolPart || hasOnlyHiddenReasoning) {
      return renderAuthorHeader?.({ isWorking: false }) ?? null;
    }

    return (
      <AiChatThinkingPlaceholder renderAuthorHeader={renderAuthorHeader} />
    );
  }

  const isAuthorHeaderInThinkingSteps =
    renderItems[0]?.type === 'thinking-steps';
  const isAuthorHeaderRenderedSeparately =
    isDefined(renderAuthorHeader) && !isAuthorHeaderInThinkingSteps;

  return (
    <div>
      <StyledMessagePartsContainer data-replay-ignore-mutations="true">
        {isAuthorHeaderRenderedSeparately &&
          renderAuthorHeader({ isWorking: false })}
        {renderItems.map((renderItem, index) => (
          <AiChatFadeIn
            key={index}
            isAnimated={
              isLastMessageStreaming &&
              (index > 0 || isAuthorHeaderRenderedSeparately)
            }
          >
            {renderItem.type === 'thinking-steps' ? (
              <ThinkingStepsDisplay
                messageId={messageId}
                renderItemIndex={index}
                parts={renderItem.parts}
                isLastMessageStreaming={isLastMessageStreaming}
                isTrailingWhileStreaming={
                  isLastMessageStreaming &&
                  !hasError &&
                  index === lastRenderItemIndex
                }
                workDurationMs={
                  index === firstThinkingStepsRenderItemIndex
                    ? workDurationMs
                    : null
                }
                renderAuthorHeader={
                  index === 0 && isAuthorHeaderInThinkingSteps
                    ? renderAuthorHeader
                    : undefined
                }
                hasOtherThinkingGroups={hasSeveralThinkingGroups}
              />
            ) : (
              <AiChatMessagePartRenderer
                part={renderItem.part}
                frontComponentIdByToolName={frontComponentIdByToolName}
                isStreaming={isLastMessageStreaming}
                isUserMessage={isUserMessage}
              />
            )}
          </AiChatFadeIn>
        ))}
      </StyledMessagePartsContainer>
    </div>
  );
};
