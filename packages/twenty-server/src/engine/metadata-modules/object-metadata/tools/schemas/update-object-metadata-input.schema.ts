import { z } from 'zod';

import { fieldReferenceSchema } from 'src/engine/core-modules/tool-provider/utils/field-reference-schema.util';

export const updateObjectMetadataInputSchema = z.strictObject({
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
  ...fieldReferenceSchema({
    prefix: 'labelIdentifier',
    description: 'Field of this object shown as the record title (e.g. "name")',
  }),
  ...fieldReferenceSchema({
    prefix: 'imageIdentifier',
    description: 'Field of this object shown as the record avatar',
  }),
  isLabelSyncedWithName: z
    .boolean()
    .optional()
    .describe('Sync label with name'),
});
