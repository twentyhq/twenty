import { type z } from 'zod';

import { type EmailDocumentSurface } from './email-document-surface';
import { emailDocumentSchema } from './email-document-schema';
import { messageEmailDocumentSchema } from './message-email-document-schema';

export const EMAIL_DOCUMENT_SCHEMA_BY_SURFACE = {
  message: messageEmailDocumentSchema,
  designed: emailDocumentSchema,
} as const satisfies Record<EmailDocumentSurface, z.ZodType>;
