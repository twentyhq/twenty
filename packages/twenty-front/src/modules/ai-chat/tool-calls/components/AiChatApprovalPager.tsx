import { styled } from '@linaria/react';
import { type ReactElement, useContext } from 'react';
import { createPortal } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatApprovalPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatApprovalPagerContext';

const StyledPagerRow = styled.div`
  display: flex;
  justify-content: center;
  margin-top: ${themeCssVariables.spacing[2]};
`;

type AiChatApprovalPagerProps = {
  children: ReactElement | null;
};

export const AiChatApprovalPager = ({ children }: AiChatApprovalPagerProps) => {
  const composerPager = useContext(AiChatApprovalPagerContext);

  if (!isDefined(children)) {
    return null;
  }

  return isDefined(composerPager) ? (
    createPortal(children, composerPager.container)
  ) : (
    <StyledPagerRow>{children}</StyledPagerRow>
  );
};
