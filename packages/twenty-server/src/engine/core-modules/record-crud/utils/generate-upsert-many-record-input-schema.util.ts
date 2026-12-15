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
          'Defaults to true. Set to false to protect existing records: a row that matches an existing record through a unique field, without naming its id, is not written when it would change that record, and is returned in skippedExistingRecords instead. Rows that name an id are always updated.',
      },
    },
  };
};
