import { StyledChatReferenceChipContainer } from '@/ai-chat/message-content/components/StyledChatReferenceChipContainer';
import { type MarkdownDisplayMode } from '@/ai-chat/message-content/types/MarkdownDisplayMode';
import { CHAT_MESSAGE_META_SPACER_HEIGHT } from '@/chat/constants/ChatMessageMetaSpacerHeight';
import { CHAT_MESSAGE_META_SPACER_WIDTH } from '@/chat/constants/ChatMessageMetaSpacerWidth';
import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

export const StyledMarkdownContainer = styled.div<{
  displayMode: MarkdownDisplayMode;
}>`
  border-radius: ${themeCssVariables.border.radius.sm};
  font-size: ${themeCssVariables.text.body.size};
  line-height: ${({ displayMode }) =>
    displayMode === 'default'
      ? themeCssVariables.text.body.lineHeightParagraph
      : themeCssVariables.text.body.lineHeightReading};
  margin: ${({ displayMode }) =>
    displayMode === 'default' ? `${themeCssVariables.spacing['1.5']} 0` : '0'};
  overflow-x: auto;
  position: relative;
  scroll-margin-bottom: ${themeCssVariables.spacing[10]};
  scroll-margin-top: ${themeCssVariables.spacing[10]};

  &:empty {
    display: none;
  }

  > :first-child {
    margin-top: 0;
  }

  > .markdown-paragraph:last-child::after {
    content: '';
    display: inline-block;
    width: ${CHAT_MESSAGE_META_SPACER_WIDTH};
  }

  &:has(> :last-child:not(.markdown-paragraph)) {
    padding-bottom: ${CHAT_MESSAGE_META_SPACER_HEIGHT};
  }

  .markdown-link,
  .markdown-link:visited {
    color: ${themeCssVariables.accent.accent11};
    text-decoration: none;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
  }

  .markdown-link:hover {
    text-decoration-line: underline;
    text-decoration-color: ${themeCssVariables.accent.accent7};
  }

  strong,
  b {
    font-weight: ${themeCssVariables.font.weight.medium};
  }

  h1,
  h2,
  h3,
  h4,
  h5,
  h6 {
    font-weight: ${themeCssVariables.font.weight.semiBold};
  }

  h1 {
    font-size: ${themeCssVariables.heading.title.size};
    line-height: ${themeCssVariables.heading.title.lineHeight};
    margin-bottom: 12px;
    margin-top: 24px;
  }

  h2 {
    font-size: ${themeCssVariables.heading.page.size};
    line-height: ${themeCssVariables.heading.page.lineHeight};
    margin-bottom: 10px;
    margin-top: 20px;
  }

  h3,
  h4,
  h5,
  h6 {
    font-size: ${themeCssVariables.heading.section.size};
    line-height: ${themeCssVariables.heading.section.lineHeight};
    margin-bottom: 8px;
    margin-top: 18px;
  }

  hr {
    background-color: ${themeCssVariables.border.color.light};
    border: none;
    height: 1px;
    margin: ${themeCssVariables.spacing[4]} 0;
  }

  ol,
  ul {
    margin: ${themeCssVariables.spacing[1]} 0;
    padding-left: ${themeCssVariables.spacing[4]};
  }

  ul {
    list-style-type: disc;
  }

  li {
    margin: ${themeCssVariables.spacing['0.5']} 0;
    padding: ${themeCssVariables.spacing['0.5']} 0;
  }

  h3,
  h4,
  h5,
  h6 {
    &:has(${StyledChatReferenceChipContainer}) {
      line-height: ${themeCssVariables.spacing[6]};
    }
  }

  :not(pre) > code {
    background-color: ${themeCssVariables.background.transparent.light};
    border-radius: ${themeCssVariables.border.radius.sm};
    font-family: ${themeCssVariables.code.font.family}, monospace;
    font-size: inherit;
    padding: ${themeCssVariables.spacing[0]} ${themeCssVariables.spacing[1]};
  }

  .markdown-code-outer-container {
    border-radius: ${themeCssVariables.border.radius.md};
    overflow: hidden;
  }

  .markdown-block-code {
    background-color: ${themeCssVariables.background.secondary};
    border: 1px solid ${themeCssVariables.border.color.medium};
    border-radius: ${themeCssVariables.border.radius.md};
    overflow-x: auto;
  }
`;

export const StyledParagraph = styled.div`
  line-height: inherit;
  margin-block: ${themeCssVariables.spacing[2]};

  &:first-child {
    margin-block-start: 0;
  }

  &:last-child {
    margin-block-end: 0;
  }
`;

export const StyledSkeletonContainer = styled.div`
  max-width: 100%;
`;

export const StyledTableScrollContainer = styled.div`
  overflow-x: auto;

  table {
    border-collapse: collapse;
    margin-block: ${themeCssVariables.spacing[2]};
    width: 100%;
  }

  th,
  td {
    border: 1px solid ${themeCssVariables.border.color.light};
    padding: ${themeCssVariables.spacing[2]};
  }

  td {
    background-color: ${themeCssVariables.background.primary};
  }

  th {
    background-color: ${themeCssVariables.background.secondary};
    font-weight: ${themeCssVariables.font.weight.medium};
    text-align: left;
  }
`;
