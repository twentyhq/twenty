import { styled } from '@linaria/react';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { useReducedMotion } from 'framer-motion';
import { type ReactNode } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { ThinkingReasoningStepRow } from '@/ai-chat/thinking-steps/components/ThinkingReasoningStepRow';
import { ThinkingStepsDurationTimeSlot } from '@/ai-chat/thinking-steps/components/ThinkingStepsDurationTimeSlot';
import { ThinkingStepsHeaderTrigger } from '@/ai-chat/thinking-steps/components/ThinkingStepsHeaderTrigger';
import { ThinkingStepsStatus } from '@/ai-chat/thinking-steps/components/ThinkingStepsStatus';
import { ThinkingStepsSummaryIndicator } from '@/ai-chat/thinking-steps/components/ThinkingStepsSummaryIndicator';
import { ThinkingStepsSummaryTrigger } from '@/ai-chat/thinking-steps/components/ThinkingStepsSummaryTrigger';
import { ThinkingToolStepRow } from '@/ai-chat/thinking-steps/components/ThinkingToolStepRow';
import { THINKING_STEPS_DATA_ATTRIBUTE } from '@/ai-chat/thinking-steps/constants/ThinkingStepsDataAttribute';
import { thinkingStepsIsExpandedFamilyState } from '@/ai-chat/thinking-steps/states/thinkingStepsIsExpandedFamilyState';
import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';
import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';
import { getThinkingStepsWorkingLabel } from '@/ai-chat/thinking-steps/utils/getThinkingStepsWorkingLabel';
import { isThinkingStepPartActive } from '@/ai-chat/thinking-steps/utils/isThinkingStepPartActive';
import { useToolDisplayContext } from '@/ai/hooks/useToolDisplayContext';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { formatRoundedDuration } from '~/utils/format/formatRoundedDuration';

const SUMMARY_LABEL_KEY = 'summary';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  font-family: ${themeCssVariables.font.family};
`;

const StyledStepsContentContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  padding-bottom: ${themeCssVariables.spacing[2]};
  padding-top: ${themeCssVariables.spacing[3]};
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
  parts,
  latestThinkingSteps = parts,
  hasToolStep = parts.some((part) => part.type !== 'reasoning'),
  isLastMessageStreaming,
  isTrailingWhileStreaming = false,
  workDurationMs,
  renderAuthorHeader,
}: {
  messageId: string;
  parts: ThinkingStepPart[];
  latestThinkingSteps?: ThinkingStepPart[];
  hasToolStep?: boolean;
  isLastMessageStreaming: boolean;
  isTrailingWhileStreaming?: boolean;
  workDurationMs?: number | null;
  renderAuthorHeader?: RenderAiChatAuthorHeader;
}) => {
  const { t } = useLingui();
  const shouldReduceMotion = useReducedMotion();
  const [isExpanded, setIsExpanded] = useAtomFamilyState(
    thinkingStepsIsExpandedFamilyState,
    messageId,
  );
  const displayContext = useToolDisplayContext();
  const { isWorking, workingLabelKey, workingLabel } =
    getThinkingStepsWorkingLabel({
      parts: latestThinkingSteps,
      isLastMessageStreaming,
      isTrailingWhileStreaming,
      displayContext,
    });

  const getDurationLabel = (durationMs: number) => {
    const duration = formatRoundedDuration(durationMs);

    return hasToolStep ? t`Worked for ${duration}` : t`Thought for ${duration}`;
  };
  const durationLabel =
    !isWorking && isDefined(workDurationMs)
      ? getDurationLabel(workDurationMs)
      : undefined;
  const hasAuthorHeader = isDefined(renderAuthorHeader);
  const hasChevron = isNonEmptyArray(parts);
  const latestStepsStartIndex = parts.length - latestThinkingSteps.length;

  const renderDurationTimeSlot = (timestamp: ReactNode) => {
    if (!isDefined(durationLabel)) {
      return timestamp;
    }

    return (
      <ThinkingStepsDurationTimeSlot
        isExpanded={isExpanded}
        durationLabel={durationLabel}
        shouldReduceMotion={shouldReduceMotion}
      >
        {timestamp}
      </ThinkingStepsDurationTimeSlot>
    );
  };

  return (
    <Collapsible.Root
      open={isExpanded}
      onOpenChange={setIsExpanded}
      render={
        <StyledContainer {...{ [THINKING_STEPS_DATA_ATTRIBUTE]: true }} />
      }
    >
      {hasAuthorHeader && (
        <ThinkingStepsHeaderTrigger
          hasChevron={hasChevron}
          isExpanded={isExpanded}
        >
          {renderAuthorHeader({
            isWorking,
            status: isWorking ? (
              <ThinkingStepsStatus
                labelKey={workingLabelKey}
                label={workingLabel}
              />
            ) : undefined,
            renderTimestamp: isDefined(durationLabel)
              ? renderDurationTimeSlot
              : undefined,
          })}
        </ThinkingStepsHeaderTrigger>
      )}
      {!hasAuthorHeader && (
        <ThinkingStepsSummaryTrigger
          label={
            <ThinkingStepsSummaryIndicator
              labelKey={isWorking ? workingLabelKey : SUMMARY_LABEL_KEY}
              label={
                isWorking
                  ? workingLabel
                  : (durationLabel ??
                    plural(parts.length, { one: '# step', other: '# steps' }))
              }
              isShimmering={isWorking}
            />
          }
          hasChevron={hasChevron}
          isExpanded={isExpanded}
        />
      )}

      <Collapsible.Panel>
        <StyledStepsContentContainer data-hover-card-ignore>
          {parts.map((part, index) => (
            <ThinkingStepRow
              key={index}
              part={part}
              isActive={
                index >= latestStepsStartIndex &&
                isThinkingStepPartActive(part, isLastMessageStreaming)
              }
            />
          ))}
        </StyledStepsContentContainer>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
};
