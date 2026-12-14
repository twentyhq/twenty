import { styled } from '@linaria/react';
import { type ReactElement, useContext } from 'react';
import { createPortal } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatApprovalPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatApprovalPagerContext';

const StyledPagerChip = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.spacing[5]};
  box-shadow: 0 0 ${themeCssVariables.spacing[5]} 0
    ${themeCssVariables.boxShadow.color};
  corner-shape: round;
  display: flex;
  margin: ${themeCssVariables.spacing[3]} auto 0;
  padding: calc(${themeCssVariables.spacing[2]} - 1px);
  width: fit-content;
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
    <StyledPagerChip>{children}</StyledPagerChip>
  );
};
