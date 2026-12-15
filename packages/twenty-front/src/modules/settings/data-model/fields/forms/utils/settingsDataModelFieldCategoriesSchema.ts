import { z } from 'zod';

import { selectOptionsSchema } from '@/object-metadata/validation-schemas/selectOptionsSchema';

export const settingsDataModelFieldCategoriesSchema = z.object({
  settings: z.object({
    categories: selectOptionsSchema.nullable().optional(),
  }),
});

export type SettingsDataModelFieldCategoriesFormValues = z.infer<
  typeof settingsDataModelFieldCategoriesSchema
>;
