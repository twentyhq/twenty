import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

// Placed on an icon by default, so its parent must be positioned
export const StyledNavigationDrawerAttentionDot = styled.span`
  background: ${themeCssVariables.color.red};
  border-radius: 50%;
  corner-shape: round;
  height: 6px;
  position: absolute;
  right: -2px;
  top: -2px;
  width: 6px;

  &[data-attention-level='GRAY'] {
    background: ${themeCssVariables.font.color.tertiary};
  }

  &[data-placement='inline'] {
    flex-shrink: 0;
    position: static;
  }
`;
