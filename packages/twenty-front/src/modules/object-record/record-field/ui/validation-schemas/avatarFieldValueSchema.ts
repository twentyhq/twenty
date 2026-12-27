import { TAG_COLORS } from 'twenty-shared/constants';
import { z } from 'zod';

import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';

export const avatarFieldValueSchema = z.object({
  iconName: z.string().nullable(),
  iconColor: z.enum(TAG_COLORS).nullable(),
  emoji: z.string().nullable(),
  backgroundColor: z.enum(TAG_COLORS).nullable(),
  files: z
    .array(
      z.object({
        fileId: z.string(),
        label: z.string(),
        extension: z.string().optional(),
        url: z.string().optional(),
      }),
    )
    .nullable(),
}) satisfies z.ZodType<FieldAvatarValue>;
