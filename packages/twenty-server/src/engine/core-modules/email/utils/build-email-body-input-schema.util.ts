import {
  buildEmailDocumentSchema,
  type EmailDocument,
  type EmailDocumentSurface,
} from 'twenty-shared/utils';
import { z } from 'zod';

import { convertEmailBodyBlocksToEmailDocument } from 'src/engine/core-modules/email/utils/convert-email-body-blocks-to-email-document.util';
import { findUnsupportedEmailMarkdown } from 'src/engine/core-modules/email/utils/find-unsupported-email-markdown.util';

const imageBlockSchema = z.strictObject({
  type: z.literal('image'),
  src: z.string().max(4_000).describe('The public https URL of the picture.'),
  alt: z.string().optional().describe('Text shown when the picture is not.'),
});

// models write Markdown far more reliably than a nested document, so the body is blocks of Markdown
// converted here into the stored email document
export const buildEmailBodyInputSchema = (surface: EmailDocumentSurface) => {
  const emailDocumentSchema = buildEmailDocumentSchema(surface);

  const textBlockSchema = z.strictObject({
    type: z.literal('text'),
    markdown: z
      .string()
      .min(1)
      .superRefine((markdown, context) => {
        for (const problem of findUnsupportedEmailMarkdown(markdown, surface)) {
          context.addIssue({
            code: 'custom',
            message: `An email cannot hold ${problem}.`,
          });
        }
      })
      .describe('Markdown text.'),
  });

  return z
    .strictObject({
      blocks: z
        .array(
          z.discriminatedUnion('type', [textBlockSchema, imageBlockSchema]),
        )
        .min(1),
    })
    .transform((input, context): EmailDocument => {
      const emailDocument = convertEmailBodyBlocksToEmailDocument(input.blocks);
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
