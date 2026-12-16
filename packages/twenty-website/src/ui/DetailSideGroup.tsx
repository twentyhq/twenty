import { styled } from '@linaria/react';

import { spacing } from '@/tokens';

export const DetailSideGroup = styled.div`
  & > * + * {
    margin-top: ${spacing(3)};
  }
`;
