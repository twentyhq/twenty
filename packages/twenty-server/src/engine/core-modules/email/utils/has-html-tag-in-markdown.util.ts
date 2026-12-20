import { Lexer, walkTokens } from 'marked';

import { HTML_LINE_BREAK_TAG_PATTERN } from 'src/engine/core-modules/record-transformer/constants/html-line-break-tag-pattern.constant';

export const hasHtmlTagInMarkdown = (markdown: string): boolean => {
  let hasHtmlTag = false;

  void walkTokens(new Lexer({ gfm: true }).lex(markdown), (token) => {
    if (
      token.type === 'html' &&
      !HTML_LINE_BREAK_TAG_PATTERN.test(token.raw.trim())
    ) {
      hasHtmlTag = true;
    }
  });

  return hasHtmlTag;
};
