import { styled } from '@linaria/react';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { type ReactNode, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { ThinkingReasoningStepRow } from '@/ai-chat/thinking-steps/components/ThinkingReasoningStepRow';
import { ThinkingStepsHeaderTrigger } from '@/ai-chat/thinking-steps/components/ThinkingStepsHeaderTrigger';
import { ThinkingStepsSummaryIndicator } from '@/ai-chat/thinking-steps/components/ThinkingStepsSummaryIndicator';
import { ThinkingStepsSummaryTrigger } from '@/ai-chat/thinking-steps/components/ThinkingStepsSummaryTrigger';
import { ThinkingToolStepRow } from '@/ai-chat/thinking-steps/components/ThinkingToolStepRow';
import { useThinkingStepsWorkingLabel } from '@/ai-chat/thinking-steps/hooks/useThinkingStepsWorkingLabel';
import { thinkingStepsIsExpandedFamilyState } from '@/ai-chat/thinking-steps/states/thinkingStepsIsExpandedFamilyState';
import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';
import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';
import { isThinkingStepPartActive } from '@/ai-chat/thinking-steps/utils/isThinkingStepPartActive';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { EASE_OUT } from '@/ui/theme/constants/EaseOut';
import { formatRoundedDuration } from '~/utils/format/formatRoundedDuration';

const SUMMARY_LABEL_KEY = 'summary';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  font-family: ${themeCssVariables.font.family};
`;

const StyledHeaderRow = styled.div`
  align-items: start;
  column-gap: ${themeCssVariables.spacing[2]};
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
`;

const StyledTimeSlot = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  position: relative;
  white-space: nowrap;

  [data-thinking-duration] {
    cursor: default;
  }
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
  renderItemIndex,
  parts,
  isLastMessageStreaming,
  isTrailingWhileStreaming = false,
  workDurationMs,
  renderAuthorHeader,
  hasOtherThinkingGroups = false,
}: {
  messageId: string;
  renderItemIndex: number;
  parts: ThinkingStepPart[];
  isLastMessageStreaming: boolean;
  isTrailingWhileStreaming?: boolean;
  workDurationMs?: number | null;
  renderAuthorHeader?: RenderAiChatAuthorHeader;
  hasOtherThinkingGroups?: boolean;
}) => {
  const { t } = useLingui();
  const shouldReduceMotion = useReducedMotion();
  const [isExpanded, setIsExpanded] = useAtomFamilyState(
    thinkingStepsIsExpandedFamilyState,
    { messageId, renderItemIndex },
  );
  const { isWorking, workingLabelKey, workingLabel } =
    useThinkingStepsWorkingLabel({
      parts,
      isLastMessageStreaming,
      isTrailingWhileStreaming,
    });
  const [wasWorkingOnMount] = useState(isWorking);

  const durationLabel =
    !isWorking && isDefined(workDurationMs)
      ? t`Thought for ${formatRoundedDuration(workDurationMs)}`
      : undefined;
  const summaryLabel =
    !isExpanded && isDefined(durationLabel)
      ? durationLabel
      : plural(parts.length, { one: '# step', other: '# steps' });
  const hasAuthorHeader = isDefined(renderAuthorHeader);
  const isSummaryInHeader = hasAuthorHeader && !hasOtherThinkingGroups;

  const textOffset = shouldReduceMotion ? 0 : isExpanded ? 3 : -3;

  const renderTimestamp = (timestamp?: ReactNode) => (
    <StyledTimeSlot>
      <AnimatePresence initial={false} mode="popLayout">
        {(isExpanded || isDefined(timestamp)) && (
          <motion.span
            key={isExpanded ? 'duration' : 'timestamp'}
            initial={{ opacity: 0, y: textOffset }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: textOffset }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.1,
              ease: EASE_OUT,
            }}
            data-thinking-duration={isExpanded || undefined}
            data-hover-card-ignore={isExpanded || undefined}
          >
            {isExpanded ? (
              <Text render={<span />} size="sm" color="tertiary">
                {durationLabel}
              </Text>
            ) : (
              timestamp
            )}
          </motion.span>
        )}
      </AnimatePresence>
    </StyledTimeSlot>
  );

  return (
    <Collapsible.Root
      open={isExpanded}
      onOpenChange={setIsExpanded}
      render={<StyledContainer data-thinking-steps />}
    >
      <StyledHeaderRow>
        <div>
          {hasAuthorHeader && (
            <ThinkingStepsHeaderTrigger
              renderAuthorHeader={(options) =>
                renderAuthorHeader({
                  ...options,
                  renderTimestamp: isDefined(durationLabel)
                    ? renderTimestamp
                    : undefined,
                })
              }
              isWorking={isWorking}
              workingLabelKey={workingLabelKey}
              workingLabel={workingLabel}
              hasChevron={isSummaryInHeader && !isWorking}
            />
          )}
          {(!hasAuthorHeader || (!isWorking && !isSummaryInHeader)) && (
            <ThinkingStepsSummaryTrigger
              label={
                <ThinkingStepsSummaryIndicator
                  labelKey={isWorking ? workingLabelKey : SUMMARY_LABEL_KEY}
                  label={isWorking ? workingLabel : summaryLabel}
                  isShimmering={isWorking}
                />
              }
              hasChevron={!isWorking}
              isUnderHeader={hasAuthorHeader}
              isEntering={hasAuthorHeader && wasWorkingOnMount}
            />
          )}
        </div>
        {!hasAuthorHeader && isDefined(durationLabel) && renderTimestamp()}
      </StyledHeaderRow>

      <Collapsible.Panel>
        <StyledStepsContentContainer data-hover-card-ignore>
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
