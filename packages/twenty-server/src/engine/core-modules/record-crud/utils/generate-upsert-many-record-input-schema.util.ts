import { type JSONSchema7 } from 'json-schema';

import { type ObjectMetadataForToolSchema } from 'src/engine/core-modules/record-crud/types/object-metadata-for-tool-schema.type';
import { generateCreateManyRecordInputSchema } from 'src/engine/core-modules/record-crud/utils/generate-create-many-record-input-schema.util';

export const generateUpsertManyRecordInputSchema = ({
  objectMetadata,
  nonUpdatableFieldMetadataIds,
}: {
  objectMetadata: Pick<ObjectMetadataForToolSchema, 'fields'>;
  nonUpdatableFieldMetadataIds?: ReadonlySet<string>;
}): JSONSchema7 => {
  const createManySchema = generateCreateManyRecordInputSchema({
    objectMetadata,
    nonUpdatableFieldMetadataIds,
  });

  return {
    ...createManySchema,
    properties: {
      ...createManySchema.properties,
      updateExisting: {
        type: 'boolean',
        description:
          'When omitted, records matched through a unique field are updated. Set to false to protect existing records: a row that matches an existing record through a unique field, without naming its id, is not written when it would change that record, and is returned in skippedExistingRecords instead. Rows that name an id are always updated.',
      },
      matchByName: {
        type: 'boolean',
        description:
          'Defaults to false. Only companies can be matched by name; other objects ignore it. Set to true so a company row with a name and no unique value (no id, no domain) reuses the existing company with that name, ignoring case and extra spaces, instead of creating a second one. A name is not unique, so the existing company is only updated when updateExisting is true; otherwise a row that would change it is not written and is returned in skippedExistingRecords. A name shared by several companies is not written and is returned in ambiguousNames; a name repeated in the same call is written once and counted in repeatedRows.',
      },
    },
  };
};
