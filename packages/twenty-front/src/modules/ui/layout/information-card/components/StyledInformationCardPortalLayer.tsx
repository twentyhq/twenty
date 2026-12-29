import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

export const StyledInformationCardPortalLayer = styled.div`
  max-width: calc(100vw - 16px);
  z-index: ${themeCssVariables.lastLayerZIndex};
`;
