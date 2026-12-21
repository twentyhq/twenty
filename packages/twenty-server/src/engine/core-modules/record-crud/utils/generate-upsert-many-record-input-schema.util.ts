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
          'When omitted, records matched through a unique field are updated. Set to false to protect existing records: a row that matches an existing record without naming its id is not written when it would change that record, and is returned in skippedExistingRecords instead. A company matched by its name alone is protected the same way unless this is true. Rows that name an id are always updated.',
      },
    },
  };
};
