import { TAG_COLORS } from 'twenty-shared/constants';
import { z } from 'zod';

import { type FieldIconValue } from '@/object-record/record-field/ui/types/FieldMetadata';

export const iconFieldValueSchema = z.object({
  name: z.string().nullable(),
  color: z.enum(TAG_COLORS).nullable(),
  backgroundColor: z.enum(TAG_COLORS).nullable(),
}) satisfies z.ZodType<FieldIconValue>;
