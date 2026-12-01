import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { IconChevronRight } from 'twenty-ui/icon';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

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

  @media (prefers-reduced-motion: no-preference) {
    &[data-is-entering] {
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
}: ThinkingStepsSummaryTriggerProps) => {
  const theme = useTheme();

  return (
    <Collapsible.Trigger
      render={
        <StyledSummaryButton
          data-is-entering={isEntering || undefined}
          data-is-under-header={isUnderHeader || undefined}
        />
      }
    >
      {label}
      {hasChevron && (
        <StyledChevronContainer>
          <IconChevronRight size={theme.icon.size.sm} />
        </StyledChevronContainer>
      )}
    </Collapsible.Trigger>
  );
};
