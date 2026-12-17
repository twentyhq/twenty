import {
  type EmailDocument,
  messageEmailDocumentSchema,
} from 'twenty-shared/utils';
import { z } from 'zod';

import { emailBodyBlockSchema } from 'src/engine/core-modules/email/schemas/email-body-block.schema';
import { convertEmailBodyBlocksToEmailDocument } from 'src/engine/core-modules/email/utils/convert-email-body-blocks-to-email-document.util';

export const emailBodyInputSchema = z
  .strictObject({ blocks: z.array(emailBodyBlockSchema).min(1) })
  .transform((input, context): EmailDocument => {
    const emailDocument = convertEmailBodyBlocksToEmailDocument(input.blocks);
    const parsedEmailDocument =
      messageEmailDocumentSchema.safeParse(emailDocument);

    if (!parsedEmailDocument.success) {
      context.addIssue({
        code: 'custom',
        message: `The body does not fit an email: ${z.prettifyError(parsedEmailDocument.error)}`,
      });

      return z.NEVER;
    }

    return emailDocument;
  });
