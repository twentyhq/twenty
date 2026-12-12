import { z } from 'zod';

import { messageEmailDocumentSchema } from './message-email-document-schema';

export const emailBodyInputSchema = z.discriminatedUnion('type', [
  messageEmailDocumentSchema,
  z.object({ type: z.literal('text'), text: z.string() }),
]);

export type EmailBodyInput = z.infer<typeof emailBodyInputSchema>;
