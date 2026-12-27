import { fieldMetadataCategoryOptionsSchema } from 'twenty-shared/metadata';
import { z } from 'zod';

export const settingsDataModelFieldCategoriesSchema = z.object({
  settings: z.object({
    categories: fieldMetadataCategoryOptionsSchema.nullable().optional(),
  }),
});

export type SettingsDataModelFieldCategoriesFormValues = z.infer<
  typeof settingsDataModelFieldCategoriesSchema
>;
