import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

export const StyledInboxAttentionBadgeDot = styled.span`
  background: currentColor;
  border-radius: 50%;
  corner-shape: round;
  height: ${themeCssVariables.spacing[1.5]};
  width: ${themeCssVariables.spacing[1.5]};
`;
