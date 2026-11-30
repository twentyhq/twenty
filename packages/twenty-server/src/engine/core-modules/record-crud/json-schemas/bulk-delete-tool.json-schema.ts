import { type JSONSchema7 } from 'json-schema';

import { generateRecordFilterJsonSchema } from 'src/engine/core-modules/record-crud/json-schemas/record-filter.json-schema';
import { type JsonSchemaDefinitions } from 'src/engine/core-modules/record-crud/types/json-schema-definitions.type';
import { type ObjectMetadataForToolSchema } from 'src/engine/core-modules/record-crud/types/object-metadata-for-tool-schema.type';
import { type RelationTargetObjectMetadataForToolSchema } from 'src/engine/core-modules/record-crud/types/relation-target-object-metadata-for-tool-schema.type';
import { buildObjectJsonSchema } from 'src/engine/core-modules/record-crud/utils/build-object-json-schema.util';

export const generateBulkDeleteToolInputSchema = ({
  objectMetadata,
  unreadableFieldMetadataIds,
  relationTargetObjectMetadataById,
}: {
  objectMetadata: Pick<ObjectMetadataForToolSchema, 'fields'>;
  unreadableFieldMetadataIds?: ReadonlySet<string>;
  relationTargetObjectMetadataById?: ReadonlyMap<
    string,
    RelationTargetObjectMetadataForToolSchema
  >;
}): JSONSchema7 => {
  const definitions: JsonSchemaDefinitions = {};

  const { reference: filterReference } = generateRecordFilterJsonSchema({
    objectMetadata,
    unreadableFieldMetadataIds,
    definitions,
    relationTargetObjectMetadataById,
  });

  return buildObjectJsonSchema({
    properties: {
      filter: {
        description:
          'Filter to select which records to delete. Supports field-level filters and logical operators (or, and, not). WARNING: A broad filter may delete many records at once. Always verify the filter scope with a find query first.',
        ...filterReference,
      },
    },
    required: ['filter'],
    definitions,
  });
};
