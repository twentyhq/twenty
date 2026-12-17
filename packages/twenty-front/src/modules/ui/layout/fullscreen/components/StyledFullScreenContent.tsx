import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

export const StyledFullScreenContent = styled.div`
  flex: 1;
  min-height: 0;
  padding: ${themeCssVariables.spacing[3]};
`;
