import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

type NestedSettingsRowProps = {
  children: ReactNode;
  isLast?: boolean;
};

const StyledNestedRow = styled.div`
  margin-left: ${themeCssVariables.spacing[8]};
  padding-left: ${themeCssVariables.spacing[4]};
  position: relative;
`;

const StyledGuide = styled.div<{ isLast: boolean }>`
  bottom: 0;
  left: 0;
  pointer-events: none;
  position: absolute;
  top: 0;
  width: ${themeCssVariables.spacing[4]};

  &::before {
    background: ${themeCssVariables.border.color.strong};
    bottom: 0;
    content: '';
    display: ${({ isLast }) => (isLast ? 'none' : 'block')};
    left: 0;
    position: absolute;
    top: 0;
    width: 1px;
  }

  &::after {
    border-bottom: 1px solid ${themeCssVariables.border.color.strong};
    border-bottom-left-radius: ${themeCssVariables.border.radius.sm};
    border-left: 1px solid ${themeCssVariables.border.color.strong};
    box-sizing: border-box;
    content: '';
    height: 50%;
    left: 0;
    position: absolute;
    top: 0;
    width: 100%;
  }
`;

// Settings rows own their top padding, so the guide covers that inset too.
export const NestedSettingsRow = ({
  children,
  isLast = false,
}: NestedSettingsRowProps) => (
  <StyledNestedRow>
    <StyledGuide aria-hidden="true" isLast={isLast} />
    {children}
  </StyledNestedRow>
);
