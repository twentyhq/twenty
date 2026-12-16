import { z } from 'zod';

import { type FieldMetadataCategoryOption } from '@/types/FieldMetadataSettings';

const hasUniqueKeys = ({
  categories,
  key,
}: {
  categories: FieldMetadataCategoryOption[];
  key: 'id' | 'value';
}) =>
  new Set(categories.map((category) => category[key])).size ===
  categories.length;

const fieldMetadataCategoryOptionSchema = z.object({
  id: z.string(),
  label: z.string().trim().min(1),
  value: z.string().min(1),
  icon: z.string().min(1),
  position: z.number(),
}) satisfies z.ZodType<FieldMetadataCategoryOption>;

export const fieldMetadataCategoryOptionsSchema = z
  .array(fieldMetadataCategoryOptionSchema)
  .min(1)
  .refine((categories) => hasUniqueKeys({ categories, key: 'id' }), {
    message: 'Category ids must be unique',
  })
  .refine((categories) => hasUniqueKeys({ categories, key: 'value' }), {
    message: 'Category values must be unique',
  });
