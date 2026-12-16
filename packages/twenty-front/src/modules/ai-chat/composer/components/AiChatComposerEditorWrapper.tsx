import { styled } from '@linaria/react';
import { type ReactNode, useContext } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH } from '@/ai-chat/constants/AiChatApprovalComposerBorderWidth';
import { AiChatApprovalComposerContext } from '@/ai-chat/contexts/AiChatApprovalComposerContext';

const StyledEditorWrapper = styled.div<{ isMobile: boolean }>`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  min-width: 0;

  .tiptap {
    background: transparent;
    border: none;
    box-shadow: none;
    color: ${themeCssVariables.font.color.primary};
    cursor: text;
    font-family: inherit;
    font-size: ${themeCssVariables.font.size.md};
    font-weight: ${themeCssVariables.font.weight.regular};
    line-height: 16px;
    max-height: ${({ isMobile }) => (isMobile ? '160px' : '320px')};
    min-height: ${({ isMobile }) =>
      isMobile ? 'auto' : themeCssVariables.spacing[6]};
    outline: none;
    overflow-y: auto;
    padding: 0;

    p {
      margin: 0;
    }

    p.is-editor-empty:first-of-type::before {
      color: ${themeCssVariables.font.color.light};
      content: attr(data-placeholder);
      float: left;
      font-weight: ${themeCssVariables.font.weight.regular};
      height: 0;
      pointer-events: none;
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
    padding-inline-end: ${themeCssVariables.spacing[2]};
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

type AiChatComposerEditorWrapperProps = {
  isMobile: boolean;
  children: ReactNode;
};

export const AiChatComposerEditorWrapper = ({
  isMobile,
  children,
}: AiChatComposerEditorWrapperProps) => {
  const { isCompact } = useContext(AiChatApprovalComposerContext);

  return (
    <StyledEditorWrapper
      isMobile={isMobile}
      data-compact-composer={isCompact || undefined}
    >
      {children}
    </StyledEditorWrapper>
  );
};
