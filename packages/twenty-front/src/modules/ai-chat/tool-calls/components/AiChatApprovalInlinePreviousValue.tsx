import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { IconArrowRight } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const PREVIOUS_VALUE_MAX_WIDTH_PX = 160;

const StyledPreviousValue = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  max-width: ${PREVIOUS_VALUE_MAX_WIDTH_PX}px;
  overflow: hidden;
  pointer-events: none;

  &,
  & * {
    color: ${themeCssVariables.font.color.tertiary};
  }
`;

const StyledArrow = styled.span`
  color: ${themeCssVariables.font.color.light};
  display: inline-flex;
  flex-shrink: 0;
`;

type AiChatApprovalInlinePreviousValueProps = {
  children: ReactNode;
};

export const AiChatApprovalInlinePreviousValue = ({
  children,
}: AiChatApprovalInlinePreviousValueProps) => {
  const theme = useTheme();

  return (
    <>
      <StyledPreviousValue aria-hidden="true">{children}</StyledPreviousValue>
      <StyledArrow aria-hidden="true">
        <IconArrowRight size={theme.icon.size.sm} />
      </StyledArrow>
    </>
  );
};
