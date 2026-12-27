import { z } from 'zod';

import { type FieldEmailsValue } from '@/object-record/record-field/ui/types/FieldMetadata';

export const emailsFieldValueSchema = z.object({
  primaryEmail: z.string(),
  additionalEmails: z.array(z.string()).nullable(),
  categories: z.record(z.string(), z.string()).nullable().optional(),
}) satisfies z.ZodType<FieldEmailsValue>;
