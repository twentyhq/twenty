import { styled } from '@linaria/react';
import { type DynamicToolUIPart, type ToolUIPart } from 'ai';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconChevronRight, ThinkingOrbitLoaderIcon } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Badge } from 'twenty-ui/primitives/data-display';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';
import { ThinkingReasoningStepRow } from '@/ai-chat/thinking-steps/components/ThinkingReasoningStepRow';
import { ThinkingStepsSummaryIndicator } from '@/ai-chat/thinking-steps/components/ThinkingStepsSummaryIndicator';
import { ThinkingToolStepRow } from '@/ai-chat/thinking-steps/components/ThinkingToolStepRow';
import { thinkingStepsIsExpandedFamilyState } from '@/ai-chat/thinking-steps/states/thinkingStepsIsExpandedFamilyState';
import { useLingeringActiveToolPart } from '@/ai-chat/thinking-steps/hooks/useLingeringActiveToolPart';
import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';
import { getThinkingStepLabel } from '@/ai-chat/thinking-steps/utils/getThinkingStepLabel';
import { isThinkingStepPartActive } from '@/ai-chat/thinking-steps/utils/isThinkingStepPartActive';
import { useToolDisplayContext } from '@/ai/hooks/useToolDisplayContext';
import { getToolDisplayIcon } from '@/ai/utils/getToolDisplayIcon';
import { getToolDisplayIconColor } from '@/ai/utils/getToolDisplayIconColor';
import { unwrapToolPartInput } from '@/ai/utils/tool-display/unwrapToolPartInput';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { ColoredIcon } from '@/ui/icon/components/ColoredIcon';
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
  color: ${themeCssVariables.font.color.tertiary};
  cursor: pointer;
  display: flex;
  font-family: inherit;
  gap: ${themeCssVariables.spacing[2]};
  max-width: 100%;
  min-height: 24px;
  min-width: 0;
  padding: 0;
  width: fit-content;

  &:hover {
    color: ${themeCssVariables.font.color.primary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 2px;
  }

  &[data-is-under-header] {
    color: ${themeCssVariables.font.color.light};
    gap: ${themeCssVariables.spacing[1]};
    margin-top: calc(-1 * ${themeCssVariables.spacing[2]});
    min-height: 20px;
  }

  &[data-is-under-header]:hover {
    color: ${themeCssVariables.font.color.tertiary};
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
  color: ${themeCssVariables.font.color.light};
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
  const { getIcon } = useIcons();

  const activePart = parts.findLast((part) =>
    isThinkingStepPartActive(part, isLastMessageStreaming),
  );
  const isWorking =
    isLastMessageStreaming &&
    (isDefined(activePart) || isTrailingWhileStreaming);
  const [wasWorkingOnMount] = useState(isWorking);

  const renderToolIcon = (toolPart: ToolUIPart | DynamicToolUIPart) => {
    const { toolName } = unwrapToolPartInput(toolPart);

    return (
      <ColoredIcon
        Icon={getToolDisplayIcon({ toolName, displayContext, getIcon })}
        color={
          getToolDisplayIconColor({ toolName, displayContext }) ??
          theme.font.color.tertiary
        }
        size={theme.icon.size.md}
        stroke={theme.icon.stroke.sm}
      />
    );
  };

  const activeToolPart = useLingeringActiveToolPart({
    activeToolPart:
      isDefined(activePart) && activePart.type !== 'reasoning'
        ? activePart
        : undefined,
    isWorking,
  });
  const workingLabelPart = activeToolPart ?? activePart;
  const workingLabel = isDefined(workingLabelPart)
    ? getThinkingStepLabel({
        part: workingLabelPart,
        isActive: true,
        displayContext,
      })
    : t`Thinking`;

  const workDuration = isDefined(workDurationMs)
    ? formatRoundedDuration(workDurationMs)
    : undefined;
  const stepCountLabel = plural(parts.length, {
    one: '# step',
    other: '# steps',
  });
  const summaryLabel = isDefined(workDuration)
    ? `${parts.length} · ${workDuration}`
    : `${parts.length}`;
  const summaryAccessibleLabel = isDefined(workDuration)
    ? t`${stepCountLabel}, ${workDuration}`
    : stepCountLabel;

  const workingIcon = isDefined(activeToolPart) ? (
    renderToolIcon(activeToolPart)
  ) : (
    <ThinkingOrbitLoaderIcon size={theme.icon.size.md} />
  );

  const hasAuthorHeader = isDefined(renderAuthorHeader);

  const trigger = (
    <Collapsible.Trigger
      render={
        <StyledSummaryButton
          aria-label={isWorking ? undefined : summaryAccessibleLabel}
        />
      }
    >
      {isWorking ? (
        <>
          <ThinkingStepsSummaryIndicator
            iconKey={activeToolPart?.toolCallId ?? 'thinking'}
            icon={hasAuthorHeader ? undefined : workingIcon}
            labelKey={activeToolPart?.toolCallId ?? 'thinking'}
            label={workingLabel}
            isWorking
          />
          {parts.length > 1 && <Badge>{parts.length}</Badge>}
        </>
      ) : (
        <Badge>{summaryLabel}</Badge>
      )}
      {!isWorking && (
        <StyledChevronContainer>
          <IconChevronRight size={theme.icon.size.sm} />
        </StyledChevronContainer>
      )}
    </Collapsible.Trigger>
  );

  const thoughtLabel = isDefined(workDuration)
    ? t`Thought for ${workDuration}`
    : stepCountLabel;

  return (
    <Collapsible.Root
      open={isExpanded}
      onOpenChange={setIsExpanded}
      render={<StyledContainer data-hover-card-ignore />}
    >
      {hasAuthorHeader ? (
        <Collapsible.Trigger
          nativeButton={false}
          render={<StyledHeaderTrigger />}
        >
          {renderAuthorHeader({
            isWorking,
            status: isWorking ? (
              <>
                <StyledStatusSeparator>·</StyledStatusSeparator>
                <ThinkingStepsSummaryIndicator
                  iconKey={activeToolPart?.toolCallId ?? 'thinking'}
                  labelKey={activeToolPart?.toolCallId ?? 'thinking'}
                  label={workingLabel}
                  isWorking
                />
              </>
            ) : undefined,
          })}
        </Collapsible.Trigger>
      ) : (
        trigger
      )}
      {hasAuthorHeader && !isWorking && (
        <Collapsible.Trigger
          render={
            <StyledSummaryButton
              data-is-entering={wasWorkingOnMount}
              data-is-under-header
            />
          }
        >
          <Text render={<span />} size="md" weight="regular">
            {thoughtLabel}
          </Text>
          <StyledChevronContainer>
            <IconChevronRight size={theme.icon.size.sm} />
          </StyledChevronContainer>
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
