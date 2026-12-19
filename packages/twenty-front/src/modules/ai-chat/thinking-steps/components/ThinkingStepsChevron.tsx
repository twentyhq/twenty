import { styled } from '@linaria/react';
import { IconChevronExpand } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledChevronContainer = styled.span`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[4]};
  justify-content: center;
  transition: opacity calc(${themeCssVariables.animation.duration.fast} * 1s)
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
`;

type ThinkingStepsChevronProps = {
  isExpanded: boolean;
  isShownOnHover?: boolean;
};

export const ThinkingStepsChevron = ({
  isExpanded,
  isShownOnHover = false,
}: ThinkingStepsChevronProps) => {
  const theme = useTheme();

  return (
    <StyledChevronContainer
      data-is-shown-on-hover={isShownOnHover || undefined}
    >
      <IconChevronExpand
        isExpanded={isExpanded}
        variant="disclosure"
        size={theme.icon.size.sm}
      />
    </StyledChevronContainer>
  );
};
