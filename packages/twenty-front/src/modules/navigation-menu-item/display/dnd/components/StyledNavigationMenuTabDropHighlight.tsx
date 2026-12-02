import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

export const StyledNavigationMenuTabDropHighlight = styled.span`
  border-radius: ${themeCssVariables.border.radius.mdRound};
  display: flex;
  min-width: 0;
  transition: box-shadow 150ms ease-in-out;

  &[data-drag-over='true'] {
    background-color: ${themeCssVariables.background.transparent.blue};
    box-shadow: 0 0 0 1px ${themeCssVariables.color.blue};
  }
`;
