import { Lexer, type Token, walkTokens } from 'marked';
import {
  EMAIL_DOCUMENT_SURFACES,
  type EmailDocumentSurface,
  isDefined,
  TIPTAP_NODE_TYPES,
} from 'twenty-shared/utils';

import { HTML_LINE_BREAK_TAG_PATTERN } from 'src/engine/core-modules/record-transformer/constants/html-line-break-tag-pattern.constant';

const describeUnsupportedToken = (
  token: Token,
  surface: EmailDocumentSurface,
): string | undefined => {
  const blockNodeTypes: readonly string[] =
    EMAIL_DOCUMENT_SURFACES[surface].blockNodeTypes;

  switch (token.type) {
    case 'html':
      return HTML_LINE_BREAK_TAG_PATTERN.test(token.raw.trim())
        ? undefined
        : 'HTML tags: write formatting as Markdown, such as **bold** or [a link](https://example.com)';
    case 'code':
      return 'code blocks: write the code as plain text';
    case 'hr':
      return blockNodeTypes.includes(TIPTAP_NODE_TYPES.DIVIDER)
        ? undefined
        : 'horizontal rules (---)';
    default:
      return undefined;
  }
};

export const findUnsupportedEmailMarkdown = (
  markdown: string,
  surface: EmailDocumentSurface,
): string[] => {
  const problems = new Set<string>();

  void walkTokens(new Lexer({ gfm: true }).lex(markdown), (token) => {
    const problem = describeUnsupportedToken(token, surface);

    if (isDefined(problem)) {
      problems.add(problem);
    }
  });

  return [...problems];
};
