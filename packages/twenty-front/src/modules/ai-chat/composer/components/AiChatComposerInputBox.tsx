import { styled } from '@linaria/react';
import { type ReactNode, useContext } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH } from '@/ai-chat/constants/AiChatApprovalComposerBorderWidth';
import { AI_CHAT_APPROVAL_COMPOSER_TRANSITION_TIMING } from '@/ai-chat/constants/AiChatApprovalComposerTransitionTiming';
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
    padding-bottom: ${themeCssVariables.spacing[10]};
    position: relative;
    transition:
      min-height ${AI_CHAT_APPROVAL_COMPOSER_TRANSITION_TIMING},
      padding ${AI_CHAT_APPROVAL_COMPOSER_TRANSITION_TIMING};

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }

  &[data-compact-composer] {
    min-height: calc(
      ${themeCssVariables.spacing[10]} - 2 *
        ${AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH}
    );
    padding: 0;
  }

  &[data-approval-composer] .tiptap {
    box-sizing: border-box;
    interpolate-size: allow-keywords;
    transition:
      height ${AI_CHAT_APPROVAL_COMPOSER_TRANSITION_TIMING},
      padding ${AI_CHAT_APPROVAL_COMPOSER_TRANSITION_TIMING};

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }

  &[data-compact-composer] .tiptap {
    height: calc(
      ${themeCssVariables.spacing[10]} - 2 *
        ${AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH}
    );
    overflow: hidden;
    padding-block: calc(
      ${themeCssVariables.spacing[3]} -
        ${AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH}
    );
    padding-inline-end: ${themeCssVariables.spacing[10]};
    padding-inline-start: ${themeCssVariables.spacing[3]};

    p,
    p.is-editor-empty:first-of-type::before {
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    p.is-editor-empty:first-of-type::before {
      height: auto;
    }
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
