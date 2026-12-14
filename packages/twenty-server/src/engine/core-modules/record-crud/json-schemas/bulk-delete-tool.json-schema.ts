import { type JSONSchema7 } from 'json-schema';

import { generateRecordFilterJsonSchema } from 'src/engine/core-modules/record-crud/json-schemas/record-filter.json-schema';
import { type JsonSchemaDefinitions } from 'src/engine/core-modules/record-crud/types/json-schema-definitions.type';
import { type ObjectMetadataForToolSchema } from 'src/engine/core-modules/record-crud/types/object-metadata-for-tool-schema.type';
import { buildObjectJsonSchema } from 'src/engine/core-modules/record-crud/utils/build-object-json-schema.util';

const DEFAULT_FILTER_DESCRIPTION =
  'Filter to select which records to delete. Supports field-level filters and logical operators (or, and, not). WARNING: A broad filter may delete many records at once. Always verify the filter scope with a find query first.';

export const generateBulkDeleteToolInputSchema = ({
  objectMetadata,
  unreadableFieldMetadataIds,
  filterDescription = DEFAULT_FILTER_DESCRIPTION,
}: {
  objectMetadata: Pick<ObjectMetadataForToolSchema, 'fields'>;
  unreadableFieldMetadataIds?: ReadonlySet<string>;
  filterDescription?: string;
}): JSONSchema7 => {
  const definitions: JsonSchemaDefinitions = {};

  const { reference: filterReference } = generateRecordFilterJsonSchema({
    objectMetadata,
    unreadableFieldMetadataIds,
    definitions,
  });

  return buildObjectJsonSchema({
    properties: {
      filter: {
        description: filterDescription,
        ...filterReference,
      },
    },
    required: ['filter'],
    definitions,
  });
};
