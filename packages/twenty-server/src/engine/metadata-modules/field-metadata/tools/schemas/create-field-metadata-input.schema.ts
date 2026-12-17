import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { z } from 'zod';

import { objectReferenceSchema } from 'src/engine/core-modules/tool-provider/utils/object-reference-schema.util';
import { RELATION_TYPE_DESCRIPTION } from 'src/engine/metadata-modules/field-metadata/tools/constants/relation-type-description.constant';
import {
  fieldMetadataDefaultValueInputSchema,
  fieldMetadataFormulaInputSchema,
  fieldMetadataOptionsInputSchema,
  fieldMetadataSettingsInputSchema,
} from 'src/engine/metadata-modules/field-metadata/tools/schemas/field-metadata-configuration-input.schema';

const relationCreationPayloadSchema = z.object({
  type: z.nativeEnum(RelationType).describe(RELATION_TYPE_DESCRIPTION),
  ...objectReferenceSchema({
    prefix: 'target',
    description: 'Object the relation points to',
    example: 'company',
  }),
  targetFieldLabel: z
    .string()
    .describe(
      'Display label of the inverse relation field created on the target object',
    ),
  targetFieldIcon: z
    .string()
    .optional()
    .describe(
      'Tabler icon name for the inverse field (e.g. IconBuildingSkyscraper). Falls back to the relation default.',
    ),
});

export const createFieldMetadataInputSchema = z.strictObject({
  ...objectReferenceSchema({
    description: 'Object to add the field to',
    example: 'company',
  }),
  type: z.enum(FieldMetadataType).describe('Field type'),
  name: z.string().describe('Field name (camelCase)'),
  label: z.string().describe('Display label'),
  description: z.string().optional().describe('Description'),
  icon: z
    .string()
    .optional()
    .describe(
      'Tabler icon name, PascalCase with "Icon" prefix (e.g. IconCurrencyDollar, IconCalendarTime, IconPaw). Set one matching the field meaning; falls back to a type-based default.',
    ),
  isNullable: z.boolean().optional().describe('Nullable'),
  isUnique: z.boolean().optional().describe('Unique constraint'),
  defaultValue: fieldMetadataDefaultValueInputSchema,
  options: fieldMetadataOptionsInputSchema,
  settings: fieldMetadataSettingsInputSchema,
  formula: fieldMetadataFormulaInputSchema,
  isLabelSyncedWithName: z
    .boolean()
    .optional()
    .describe('Sync label with name'),
  isRemoteCreation: z.boolean().optional().describe('Remote field creation'),
  relationCreationPayload: relationCreationPayloadSchema
    .optional()
    .describe(
      'Required when type is RELATION. Defines the relation direction and the inverse field created on the target object.',
    ),
  morphRelationsCreationPayload: z
    .array(relationCreationPayloadSchema)
    .min(1)
    .optional()
    .describe(
      'Required when type is MORPH_RELATION: one entry per target object, all with the same type. Each target gets its own field, named after the field and the target (name "owner" to person and company gives ownerPerson and ownerCompany), and an inverse field on the target object.',
    ),
});
