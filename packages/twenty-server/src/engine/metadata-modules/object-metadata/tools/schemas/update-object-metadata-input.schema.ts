import { z } from 'zod';

export const updateObjectMetadataInputSchema = z.object({
  id: z.uuid().describe('Object ID'),
  labelSingular: z.string().optional().describe('Singular label'),
  labelPlural: z.string().optional().describe('Plural label'),
  nameSingular: z.string().optional().describe('Singular name'),
  namePlural: z.string().optional().describe('Plural name'),
  description: z.string().optional().describe('Description'),
  icon: z
    .string()
    .optional()
    .describe('Tabler icon name (e.g. IconBuildingSkyscraper)'),
  shortcut: z.string().optional().describe('Keyboard shortcut'),
  isActive: z.boolean().optional().describe('Active state'),
  labelIdentifierFieldName: z
    .string()
    .optional()
    .describe(
      'Name of the field shown as the record title, e.g. "name". Must be a field of this object.',
    ),
  labelIdentifierFieldMetadataId: z
    .uuid()
    .optional()
    .describe('Alternative to labelIdentifierFieldName: the field id.'),
  imageIdentifierFieldName: z
    .string()
    .optional()
    .describe(
      'Name of the field shown as the record avatar. Must be a field of this object.',
    ),
  imageIdentifierFieldMetadataId: z
    .uuid()
    .optional()
    .describe('Alternative to imageIdentifierFieldName: the field id.'),
  isLabelSyncedWithName: z
    .boolean()
    .optional()
    .describe('Sync label with name'),
});
