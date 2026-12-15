import { styled } from '@linaria/react';
import { type ReactNode, useContext } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH } from '@/ai-chat/constants/AiChatApprovalComposerBorderWidth';
import { AI_CHAT_COMPOSER_MIN_HEIGHT } from '@/ai-chat/composer/constants/AiChatComposerMinHeight';
import { AiChatApprovalComposerContext } from '@/ai-chat/contexts/AiChatApprovalComposerContext';
import { StyledChatComposerBox } from '@/chat/components/StyledChatComposerBox';

const StyledInputBox = styled(StyledChatComposerBox)<{ isMobile: boolean }>`
  box-shadow: 0 0 ${themeCssVariables.spacing[5]} 0
    ${themeCssVariables.boxShadow.color};
  min-height: ${({ isMobile }) =>
    isMobile ? 'auto' : AI_CHAT_COMPOSER_MIN_HEIGHT};

  &[data-approval-composer] {
    background: transparent;
    border: none;
    box-shadow: none;
    min-height: calc(
      ${AI_CHAT_COMPOSER_MIN_HEIGHT} - 2 *
        ${AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH}
    );
    min-width: 0;
  }

  &[data-compact-composer] {
    align-items: center;
    flex-direction: row;
    gap: 0;
    min-height: calc(
      ${themeCssVariables.spacing[10]} - 2 *
        ${AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH}
    );
    padding: 0
      calc(
        ${themeCssVariables.spacing[2]} -
          ${AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH}
      )
      0 0;
  }
`;

type AiChatComposerInputBoxProps = {
  isMobile: boolean;
  children: ReactNode;
};

export const AiChatComposerInputBox = ({
  isMobile,
  children,
}: AiChatComposerInputBoxProps) => {
  const { hasApprovalComposer, isCompact } = useContext(
    AiChatApprovalComposerContext,
  );

  return (
    <StyledInputBox
      isMobile={isMobile}
      data-approval-composer={hasApprovalComposer || undefined}
      data-compact-composer={isCompact || undefined}
    >
      {children}
    </StyledInputBox>
  );
};
