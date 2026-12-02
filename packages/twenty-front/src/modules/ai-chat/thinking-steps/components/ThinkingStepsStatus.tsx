import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

import { ThinkingStepsSummaryIndicator } from '@/ai-chat/thinking-steps/components/ThinkingStepsSummaryIndicator';

const StyledSeparator = styled.span`
  color: ${themeCssVariables.font.color.light};
`;

type ThinkingStepsStatusProps = {
  labelKey: string;
  label: string;
};

export const ThinkingStepsStatus = ({
  labelKey,
  label,
}: ThinkingStepsStatusProps) => (
  <>
    <StyledSeparator aria-hidden>·</StyledSeparator>
    <ThinkingStepsSummaryIndicator labelKey={labelKey} label={label} />
  </>
);
