import { styled } from '@linaria/react';

import { fontFamily, fontSize, semanticColor } from '@/tokens';

export const MonoLabel = styled.span`
  color: ${semanticColor.inkMuted};
  font-family: ${fontFamily('mono')};
  font-size: ${fontSize(3)};
  text-transform: uppercase;
`;
