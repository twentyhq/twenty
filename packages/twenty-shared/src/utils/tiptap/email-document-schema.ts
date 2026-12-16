import { type z } from 'zod';

import { buildEmailDocumentSchema } from './build-email-document-schema';

export const emailDocumentSchema = buildEmailDocumentSchema('designed');

export type EmailDocument = z.infer<typeof emailDocumentSchema>;
