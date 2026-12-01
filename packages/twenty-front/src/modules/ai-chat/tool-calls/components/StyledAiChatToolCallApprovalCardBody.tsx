import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

export const StyledAiChatToolCallApprovalCardBody = styled.div<{
  isBoxed?: boolean;
}>`
  background-color: ${({ isBoxed = true }) =>
    isBoxed ? themeCssVariables.background.primary : 'transparent'};
  border: ${({ isBoxed = true }) =>
    isBoxed ? `1px solid ${themeCssVariables.border.color.medium}` : 'none'};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;
  padding: ${({ isBoxed = true }) =>
    isBoxed ? themeCssVariables.spacing[2] : '0'};
`;
