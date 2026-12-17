import { Lexer, walkTokens } from 'marked';
import {
  buildEmailDocument,
  buildEmailDocumentSchema,
  type EmailDocument,
  type EmailDocumentNode,
  type EmailDocumentSurface,
  isDefined,
  isNonEmptyArray,
  TIPTAP_MARK_TYPES,
  TIPTAP_NODE_TYPES,
  type TipTapNode,
} from 'twenty-shared/utils';
import { z } from 'zod';

import { HTML_LINE_BREAK_TAG_PATTERN } from 'src/engine/core-modules/record-transformer/constants/html-line-break-tag-pattern.constant';
import { convertMarkdownToRichTextDocument } from 'src/engine/core-modules/record-transformer/utils/convert-markdown-to-rich-text-document.util';

const EMAIL_MAX_HEADING_LEVEL = 3;

const hasHtmlTag = (markdown: string) => {
  let hasHtml = false;

  void walkTokens(new Lexer({ gfm: true }).lex(markdown), (token) => {
    if (
      token.type === 'html' &&
      !HTML_LINE_BREAK_TAG_PATTERN.test(token.raw.trim())
    ) {
      hasHtml = true;
    }
  });

  return hasHtml;
};

const convertToEmailNode = ({
  marks,
  content,
  ...node
}: TipTapNode): TipTapNode => {
  const emailNode: TipTapNode = node;
  const emailMarks = marks?.filter(
    (mark) => mark.type !== TIPTAP_MARK_TYPES.CODE,
  );

  if (isNonEmptyArray(emailMarks)) {
    emailNode.marks = emailMarks;
  }

  if (isDefined(content)) {
    emailNode.content = content.map(convertToEmailNode);
  }

  if (node.type === TIPTAP_NODE_TYPES.HEADING) {
    emailNode.attrs = {
      ...node.attrs,
      level: Math.min(Number(node.attrs?.level), EMAIL_MAX_HEADING_LEVEL),
    };
  }

  return emailNode;
};

const textBlockSchema = z.strictObject({
  type: z.literal('text'),
  markdown: z
    .string()
    .min(1)
    .refine(
      (markdown) => !hasHtmlTag(markdown),
      'An email cannot hold HTML tags: write formatting as Markdown, such as **bold** or [a link](https://example.com).',
    )
    .describe('Markdown text.'),
});

const imageBlockSchema = z.strictObject({
  type: z.literal('image'),
  src: z.string().max(4_000).describe('The public https URL of the picture.'),
  alt: z.string().optional().describe('Text shown when the picture is not.'),
});

const convertBlockToEmailNodes = (
  block: z.infer<typeof textBlockSchema> | z.infer<typeof imageBlockSchema>,
): EmailDocumentNode[] => {
  switch (block.type) {
    case 'text':
      return (
        convertMarkdownToRichTextDocument(block.markdown).content ?? []
      ).map(convertToEmailNode);
    case 'image':
      return [
        {
          type: TIPTAP_NODE_TYPES.IMAGE,
          attrs: { src: block.src, alt: block.alt ?? null },
        },
      ];
  }
};

export const buildEmailBodyInputSchema = (surface: EmailDocumentSurface) => {
  const emailDocumentSchema = buildEmailDocumentSchema(surface);

  return z
    .strictObject({
      blocks: z
        .array(
          z.discriminatedUnion('type', [textBlockSchema, imageBlockSchema]),
        )
        .min(1),
    })
    .transform((input, context): EmailDocument => {
      const emailDocument = buildEmailDocument(
        input.blocks.flatMap(convertBlockToEmailNodes),
      );
      const parsedEmailDocument = emailDocumentSchema.safeParse(emailDocument);

      if (!parsedEmailDocument.success) {
        context.addIssue({
          code: 'custom',
          message: `The body does not fit an email: ${z.prettifyError(parsedEmailDocument.error)}`,
        });

        return z.NEVER;
      }

      return emailDocument;
    });
};
