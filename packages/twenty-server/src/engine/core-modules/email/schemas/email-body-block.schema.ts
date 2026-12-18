import { z } from 'zod';

import { hasHtmlTagInMarkdown } from 'src/engine/core-modules/email/utils/has-html-tag-in-markdown.util';

export const emailBodyBlockSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('text'),
    markdown: z
      .string()
      .min(1)
      .refine(
        (markdown) => !hasHtmlTagInMarkdown(markdown),
        'An email cannot hold HTML tags: write formatting as Markdown, such as **bold** or [a link](https://example.com).',
      )
      .describe('Markdown text.'),
  }),
  z.strictObject({
    type: z.literal('image'),
    src: z.string().max(4_000).describe('The public https URL of the picture.'),
    alt: z.string().optional().describe('Text shown when the picture is not.'),
  }),
]);
