import { t } from '@lingui/core/macro';
import { z } from 'zod';

const categoryOptionSchema = z.object({
  id: z.string(),
  label: z.string().trim().min(1),
  value: z.string().min(1),
  icon: z.string().min(1),
  position: z.number(),
});

const categoryOptionsSchema = z
  .array(categoryOptionSchema)
  .min(1)
  .refine(
    (categories) =>
      new Set(categories.map(({ id }) => id)).size === categories.length,
    { error: () => t`Options must have unique ids` },
  )
  .refine(
    (categories) =>
      new Set(categories.map(({ value }) => value)).size === categories.length,
    { error: () => t`Options must have unique values` },
  );

export const settingsDataModelFieldCategoriesSchema = z.object({
  settings: z.object({
    categories: categoryOptionsSchema.nullable().optional(),
  }),
});

export type SettingsDataModelFieldCategoriesFormValues = z.infer<
  typeof settingsDataModelFieldCategoriesSchema
>;
