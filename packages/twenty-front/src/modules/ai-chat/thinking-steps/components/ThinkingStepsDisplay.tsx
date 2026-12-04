import { styled } from '@linaria/react';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { type ReactNode } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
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
import { CHAT_MESSAGE_HEADER_HEIGHT } from '@/chat/constants/ChatMessageHeaderHeight';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { EASE_OUT } from '@/ui/theme/constants/EaseOut';
import { formatRoundedDuration } from '~/utils/format/formatRoundedDuration';

const SUMMARY_LABEL_KEY = 'summary';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  font-family: ${themeCssVariables.font.family};
`;

const StyledTimeSlot = styled.span`
  align-items: center;
  display: inline-grid;
  flex-shrink: 0;
  height: ${CHAT_MESSAGE_HEADER_HEIGHT};
  justify-items: start;
  line-height: ${CHAT_MESSAGE_HEADER_HEIGHT};
  position: relative;
  text-align: start;
  white-space: nowrap;
`;

const StyledTimeLabel = styled(motion.span)`
  grid-area: 1 / 1;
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
  const { isWorking, workingLabelKey, workingLabel } =
    useThinkingStepsWorkingLabel({
      parts: latestThinkingSteps,
      isLastMessageStreaming,
      isTrailingWhileStreaming,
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
  const renderTimestamp = (timestamp: ReactNode) => (
    <StyledTimeSlot>
      <AnimatePresence initial={false} mode="popLayout">
        <StyledTimeLabel
          key={isExpanded ? 'duration' : 'timestamp'}
          initial={{
            opacity: 0,
            clipPath: doNotTranslate('inset(0 100% 0 0)'),
          }}
          animate={{ opacity: 1, clipPath: doNotTranslate('inset(0 0% 0 0)') }}
          exit={{ opacity: 0 }}
          transition={{
            type: 'tween',
            duration: shouldReduceMotion ? 0 : 0.1,
            ease: EASE_OUT,
          }}
        >
          {isExpanded ? (
            <Text render={<span />} size="sm" color="tertiary">
              {durationLabel}
            </Text>
          ) : (
            timestamp
          )}
        </StyledTimeLabel>
      </AnimatePresence>
    </StyledTimeSlot>
  );

  return (
    <Collapsible.Root
      open={isExpanded}
      onOpenChange={setIsExpanded}
      render={<StyledContainer data-thinking-steps />}
    >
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
          hasChevron={parts.length > 0}
          isExpanded={isExpanded}
        />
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
          hasChevron={parts.length > 0}
        />
      )}

      <Collapsible.Panel>
        <StyledStepsContentContainer data-hover-card-ignore>
          {parts.map((part, index) => (
            <ThinkingStepRow
              key={index}
              part={part}
              isActive={
                index >= parts.length - latestThinkingSteps.length &&
                isThinkingStepPartActive(part, isLastMessageStreaming)
              }
            />
          ))}
        </StyledStepsContentContainer>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
};
