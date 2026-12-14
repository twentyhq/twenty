import { styled } from '@linaria/react';
import { IconChevronRight } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledChevronContainer = styled.span`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[4]};
  justify-content: center;
  transform: rotate(0deg);
  transition:
    opacity calc(${themeCssVariables.animation.duration.fast} * 1s) ease-in-out,
    transform calc(${themeCssVariables.animation.duration.fast} * 1s)
      ease-in-out;
  width: ${themeCssVariables.spacing[4]};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  &[data-is-shown-on-hover] {
    color: ${themeCssVariables.font.color.light};
    opacity: 0;
  }

  [data-thinking-steps-trigger]:hover &[data-is-shown-on-hover],
  [data-thinking-steps-trigger]:focus-visible &[data-is-shown-on-hover],
  [data-panel-open] &[data-is-shown-on-hover] {
    opacity: 1;
  }

  [data-panel-open] & {
    transform: rotate(90deg);
  }
`;

type ThinkingStepsChevronProps = {
  isShownOnHover?: boolean;
};

export const ThinkingStepsChevron = ({
  isShownOnHover = false,
}: ThinkingStepsChevronProps) => {
  const theme = useTheme();

  return (
    <StyledChevronContainer
      data-is-shown-on-hover={isShownOnHover || undefined}
    >
      <IconChevronRight size={theme.icon.size.sm} />
    </StyledChevronContainer>
  );
};
