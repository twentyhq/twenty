import { styled } from '@linaria/react';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconChevronRight } from 'twenty-ui/icon';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { ThinkingReasoningStepRow } from '@/ai-chat/thinking-steps/components/ThinkingReasoningStepRow';
import { ThinkingStepsSummaryIndicator } from '@/ai-chat/thinking-steps/components/ThinkingStepsSummaryIndicator';
import { ThinkingToolStepRow } from '@/ai-chat/thinking-steps/components/ThinkingToolStepRow';
import { useLingeringActiveToolPart } from '@/ai-chat/thinking-steps/hooks/useLingeringActiveToolPart';
import { thinkingStepsIsExpandedFamilyState } from '@/ai-chat/thinking-steps/states/thinkingStepsIsExpandedFamilyState';
import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';
import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';
import { getThinkingStepLabel } from '@/ai-chat/thinking-steps/utils/getThinkingStepLabel';
import { isThinkingStepPartActive } from '@/ai-chat/thinking-steps/utils/isThinkingStepPartActive';
import { EXECUTE_TOOL_NAME } from '@/ai/constants/ExecuteToolName';
import { useToolDisplayContext } from '@/ai/hooks/useToolDisplayContext';
import { unwrapToolPartInput } from '@/ai/utils/tool-display/unwrapToolPartInput';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { formatRoundedDuration } from '~/utils/format/formatRoundedDuration';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  font-family: ${themeCssVariables.font.family};
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledStepsContentContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  padding-bottom: ${themeCssVariables.spacing[2]};
  padding-top: ${themeCssVariables.spacing[1]};
`;

const StyledSummaryButton = styled.button`
  align-items: center;
  background: none;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.light};
  cursor: pointer;
  display: flex;
  font-family: inherit;
  gap: ${themeCssVariables.spacing[1]};
  max-width: 100%;
  min-height: 24px;
  min-width: 0;
  padding: 0;
  width: fit-content;

  &:hover {
    color: ${themeCssVariables.font.color.tertiary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 2px;
  }

  &[data-is-under-header] {
    margin-top: calc(-1 * ${themeCssVariables.spacing[2]});
    min-height: 20px;
  }

  @media (prefers-reduced-motion: no-preference) {
    &[data-is-entering='true'] {
      animation: thinking-summary-enter
        calc(${themeCssVariables.animation.duration.normal} * 1s) ease-out both;
    }
  }

  @keyframes thinking-summary-enter {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const StyledStatusSeparator = styled.span`
  color: ${themeCssVariables.font.color.light};
`;

const StyledHeaderTrigger = styled.div`
  border-radius: ${themeCssVariables.border.radius.sm};
  cursor: pointer;
  width: fit-content;

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }
`;

const StyledChevronContainer = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  height: 16px;
  justify-content: center;
  opacity: 0;
  transform: rotate(0deg);
  transition:
    opacity calc(${themeCssVariables.animation.duration.fast} * 1s) ease-in-out,
    transform calc(${themeCssVariables.animation.duration.fast} * 1s)
      ease-in-out;
  width: 16px;

  button:hover > &,
  button:focus-visible > & {
    opacity: 1;
  }

  [data-panel-open] & {
    opacity: 1;
    transform: rotate(90deg);
  }
`;

const ThinkingStepRow = ({
  isActive,
  part,
}: {
  isActive: boolean;
  part: ThinkingStepPart;
}) =>
  part.type === 'reasoning' ? (
    <ThinkingReasoningStepRow part={part} isActive={isActive} />
  ) : (
    <ThinkingToolStepRow part={part} isActive={isActive} />
  );

export const ThinkingStepsDisplay = ({
  messageId,
  renderItemIndex,
  parts,
  isLastMessageStreaming,
  isTrailingWhileStreaming = false,
  workDurationMs,
  renderAuthorHeader,
}: {
  messageId: string;
  renderItemIndex: number;
  parts: ThinkingStepPart[];
  isLastMessageStreaming: boolean;
  isTrailingWhileStreaming?: boolean;
  workDurationMs?: number | null;
  renderAuthorHeader?: RenderAiChatAuthorHeader;
}) => {
  const { t } = useLingui();
  const theme = useTheme();
  const [isExpanded, setIsExpanded] = useAtomFamilyState(
    thinkingStepsIsExpandedFamilyState,
    { messageId, renderItemIndex },
  );
  const displayContext = useToolDisplayContext();

  const activePart = parts.findLast((part) =>
    isThinkingStepPartActive(part, isLastMessageStreaming),
  );
  const isWorking =
    isLastMessageStreaming &&
    (isDefined(activePart) || isTrailingWhileStreaming);
  const [wasWorkingOnMount] = useState(isWorking);

  const labelledActivePart =
    isDefined(activePart) &&
    activePart.type !== 'reasoning' &&
    unwrapToolPartInput(activePart).toolName === EXECUTE_TOOL_NAME
      ? undefined
      : activePart;
  const activeToolPart = useLingeringActiveToolPart({
    activeToolPart:
      isDefined(labelledActivePart) && labelledActivePart.type !== 'reasoning'
        ? labelledActivePart
        : undefined,
    isWorking,
  });
  const workingLabelPart = activeToolPart ?? labelledActivePart;
  const workingLabel = isDefined(workingLabelPart)
    ? getThinkingStepLabel({
        part: workingLabelPart,
        isActive: true,
        displayContext,
      })
    : t`Thinking`;

  const summaryLabel = isDefined(workDurationMs)
    ? t`Thought for ${formatRoundedDuration(workDurationMs)}`
    : plural(parts.length, { one: '# step', other: '# steps' });

  const workingIndicator = (
    <ThinkingStepsSummaryIndicator
      labelKey={activeToolPart?.toolCallId ?? 'thinking'}
      label={workingLabel}
    />
  );
  const hasAuthorHeader = isDefined(renderAuthorHeader);

  return (
    <Collapsible.Root
      open={isExpanded}
      onOpenChange={setIsExpanded}
      render={<StyledContainer data-hover-card-ignore />}
    >
      {hasAuthorHeader && (
        <Collapsible.Trigger
          nativeButton={false}
          render={<StyledHeaderTrigger />}
        >
          {renderAuthorHeader({
            isWorking,
            status: isWorking ? (
              <>
                <StyledStatusSeparator>·</StyledStatusSeparator>
                {workingIndicator}
              </>
            ) : undefined,
          })}
        </Collapsible.Trigger>
      )}
      {(!hasAuthorHeader || !isWorking) && (
        <Collapsible.Trigger
          render={
            <StyledSummaryButton
              data-is-entering={
                hasAuthorHeader && wasWorkingOnMount ? true : undefined
              }
              data-is-under-header={hasAuthorHeader || undefined}
            />
          }
        >
          {hasAuthorHeader ? (
            <Text render={<span />} size="md" weight="regular">
              {summaryLabel}
            </Text>
          ) : (
            <ThinkingStepsSummaryIndicator
              labelKey={
                isWorking
                  ? (activeToolPart?.toolCallId ?? 'thinking')
                  : 'summary'
              }
              label={isWorking ? workingLabel : summaryLabel}
              isShimmering={isWorking}
            />
          )}
          {!isWorking && (
            <StyledChevronContainer>
              <IconChevronRight size={theme.icon.size.sm} />
            </StyledChevronContainer>
          )}
        </Collapsible.Trigger>
      )}

      <Collapsible.Panel>
        <StyledStepsContentContainer>
          {parts.map((part, index) => (
            <ThinkingStepRow
              key={index}
              part={part}
              isActive={isThinkingStepPartActive(part, isLastMessageStreaming)}
            />
          ))}
        </StyledStepsContentContainer>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
};
