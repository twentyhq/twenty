import { styled } from '@linaria/react';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { ThinkingReasoningStepRow } from '@/ai-chat/thinking-steps/components/ThinkingReasoningStepRow';
import { ThinkingStepsHeaderTrigger } from '@/ai-chat/thinking-steps/components/ThinkingStepsHeaderTrigger';
import { ThinkingStepsLingeringToolPartEffect } from '@/ai-chat/thinking-steps/components/ThinkingStepsLingeringToolPartEffect';
import { ThinkingStepsSummaryIndicator } from '@/ai-chat/thinking-steps/components/ThinkingStepsSummaryIndicator';
import { ThinkingStepsSummaryTrigger } from '@/ai-chat/thinking-steps/components/ThinkingStepsSummaryTrigger';
import { ThinkingToolStepRow } from '@/ai-chat/thinking-steps/components/ThinkingToolStepRow';
import { useThinkingStepsWorkingLabel } from '@/ai-chat/thinking-steps/hooks/useThinkingStepsWorkingLabel';
import { thinkingStepsIsExpandedFamilyState } from '@/ai-chat/thinking-steps/states/thinkingStepsIsExpandedFamilyState';
import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';
import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';
import { isThinkingStepPartActive } from '@/ai-chat/thinking-steps/utils/isThinkingStepPartActive';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { formatRoundedDuration } from '~/utils/format/formatRoundedDuration';

const SUMMARY_LABEL_KEY = 'summary';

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
  const [isExpanded, setIsExpanded] = useAtomFamilyState(
    thinkingStepsIsExpandedFamilyState,
    { messageId, renderItemIndex },
  );
  const {
    isWorking,
    workingLabelKey,
    workingLabel,
    isLingeringToolPartExpiring,
    clearLingeringToolPart,
  } = useThinkingStepsWorkingLabel({
    parts,
    isLastMessageStreaming,
    isTrailingWhileStreaming,
  });
  const [wasWorkingOnMount] = useState(isWorking);

  const summaryLabel = isDefined(workDurationMs)
    ? t`Thought for ${formatRoundedDuration(workDurationMs)}`
    : plural(parts.length, { one: '# step', other: '# steps' });
  const hasAuthorHeader = isDefined(renderAuthorHeader);

  return (
    <Collapsible.Root
      open={isExpanded}
      onOpenChange={setIsExpanded}
      render={<StyledContainer data-hover-card-ignore />}
    >
      <ThinkingStepsLingeringToolPartEffect
        isLingeringToolPartExpiring={isLingeringToolPartExpiring}
        clearLingeringToolPart={clearLingeringToolPart}
      />
      {hasAuthorHeader && (
        <ThinkingStepsHeaderTrigger
          renderAuthorHeader={renderAuthorHeader}
          isWorking={isWorking}
          workingIndicator={
            <ThinkingStepsSummaryIndicator
              labelKey={workingLabelKey}
              label={workingLabel}
            />
          }
        />
      )}
      {(!hasAuthorHeader || !isWorking) && (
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
