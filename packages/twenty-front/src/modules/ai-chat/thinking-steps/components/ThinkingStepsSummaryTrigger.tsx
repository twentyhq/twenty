import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatFadeIn } from '@/ai-chat/components/AiChatFadeIn';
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
  min-height: 24px;
  min-width: 0;
  padding: 0;
  width: fit-content;

  &:hover {
    color: ${themeCssVariables.font.color.tertiary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }

  &[data-is-under-header] {
    margin-top: calc(-1 * ${themeCssVariables.spacing[2]});
    min-height: 20px;
  }
`;

type ThinkingStepsSummaryTriggerProps = {
  label: ReactNode;
  hasChevron: boolean;
  isUnderHeader: boolean;
  isEntering: boolean;
};

export const ThinkingStepsSummaryTrigger = ({
  label,
  hasChevron,
  isUnderHeader,
  isEntering,
}: ThinkingStepsSummaryTriggerProps) => (
  <AiChatFadeIn isAnimated={isEntering}>
    <Collapsible.Trigger
      render={
        <StyledSummaryButton
          data-hover-card-ignore
          data-thinking-steps-trigger
          data-is-under-header={isUnderHeader || undefined}
        />
      }
    >
      {label}
      {hasChevron && <ThinkingStepsChevron />}
    </Collapsible.Trigger>
  </AiChatFadeIn>
);
