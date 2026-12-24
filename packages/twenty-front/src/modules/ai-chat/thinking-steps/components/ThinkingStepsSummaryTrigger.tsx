import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { ThinkingStepsChevron } from '@/ai-chat/thinking-steps/components/ThinkingStepsChevron';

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
  min-height: ${themeCssVariables.spacing[6]};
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
`;

type ThinkingStepsSummaryTriggerProps = {
  label: ReactNode;
  hasChevron: boolean;
  isExpanded: boolean;
};

export const ThinkingStepsSummaryTrigger = ({
  label,
  hasChevron,
  isExpanded,
}: ThinkingStepsSummaryTriggerProps) => (
  <Collapsible.Trigger
    render={
      <StyledSummaryButton data-hover-card-ignore data-thinking-steps-trigger />
    }
  >
    {label}
    {hasChevron && <ThinkingStepsChevron isExpanded={isExpanded} />}
  </Collapsible.Trigger>
);
