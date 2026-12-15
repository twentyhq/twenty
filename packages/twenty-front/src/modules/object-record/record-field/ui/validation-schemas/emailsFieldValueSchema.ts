import { z } from 'zod';

import { type FieldEmailsValue } from '@/object-record/record-field/ui/types/FieldMetadata';

export const emailsFieldValueSchema = z.object({
  primaryEmail: z.string(),
  primaryEmailCategory: z.string().nullable().optional(),
  additionalEmails: z.array(z.string()).nullable(),
  additionalEmailCategories: z
    .record(z.string(), z.string())
    .nullable()
    .optional(),
}) satisfies z.ZodType<FieldEmailsValue>;
