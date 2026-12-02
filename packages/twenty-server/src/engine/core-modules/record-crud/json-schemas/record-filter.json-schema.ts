import { type JSONSchema7 } from 'json-schema';
import { RelationType } from 'twenty-shared/types';
import {
  isDefined,
  shouldExcludeFieldFromAgentToolSchema,
} from 'twenty-shared/utils';

import { isFilterableRelationFieldMetadata } from 'src/engine/api/common/common-args-processors/filter-arg-processor/utils/is-filterable-relation-field-metadata.util';
import { generateFieldFilterJsonSchema } from 'src/engine/core-modules/record-crud/json-schemas/field-filters.json-schema';
import { type JsonSchemaDefinitions } from 'src/engine/core-modules/record-crud/types/json-schema-definitions.type';
import { type ObjectMetadataForToolSchema } from 'src/engine/core-modules/record-crud/types/object-metadata-for-tool-schema.type';
import {
  type RelationTargetObjectMetadataById,
  type RelationTargetObjectMetadataForToolSchema,
} from 'src/engine/core-modules/record-crud/types/relation-target-object-metadata-for-tool-schema.type';
import { referenceJsonSchemaDefinition } from 'src/engine/core-modules/record-crud/utils/reference-json-schema-definition.util';
import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';

const RECORD_FILTER_NAME = 'RecordFilter';

const buildLogicalFilterProperties = ({
  recordFilterReference,
  isDescribed,
}: {
  recordFilterReference: JSONSchema7;
  isDescribed: boolean;
}): Record<string, JSONSchema7> => ({
  or: {
    ...(isDescribed && {
      description: 'OR condition - matches if ANY of the filters match',
    }),
    type: 'array',
    items: recordFilterReference,
  },
  and: {
    ...(isDescribed && {
      description: 'AND condition - matches if ALL filters match',
    }),
    type: 'array',
    items: recordFilterReference,
  },
  not: {
    ...(isDescribed && {
      description: 'NOT condition - matches if the filter does NOT match',
    }),
    ...recordFilterReference,
  },
});

const buildRelationFilterProperty = ({
  field,
  definitions,
  relationTargetObjectMetadataById,
}: {
  field: FlatFieldMetadata;
  definitions: JsonSchemaDefinitions;
  relationTargetObjectMetadataById?: RelationTargetObjectMetadataById;
}): JSONSchema7 | undefined => {
  if (
    !isDefined(relationTargetObjectMetadataById) ||
    !isMorphOrRelationFlatFieldMetadata(field) ||
    !isFilterableRelationFieldMetadata(field) ||
    !isDefined(field.relationTargetObjectMetadataId)
  ) {
    return undefined;
  }

  const relationTarget = relationTargetObjectMetadataById.get(
    field.relationTargetObjectMetadataId,
  );
  const isOneToMany = field.settings?.relationType === RelationType.ONE_TO_MANY;

  // One-to-many system targets (taskTargets, timelineActivities) are junctions: costly, rarely a lookup
  if (!isDefined(relationTarget) || (isOneToMany && relationTarget.isSystem)) {
    return undefined;
  }

  return {
    description: isOneToMany
      ? `Filter by fields of related ${relationTarget.nameSingular} records (matches if at least one does)`
      : `Filter by fields of the related ${relationTarget.nameSingular}`,
    ...referenceRelationTargetRecordFilter({ relationTarget, definitions }),
  };
};

const buildRecordFilterProperties = ({
  fields,
  unreadableFieldMetadataIds,
  definitions,
  additionalExcludedFieldNames = [],
  definitionNamePrefix,
  relationTargetObjectMetadataById,
}: {
  fields: FlatFieldMetadata[];
  unreadableFieldMetadataIds?: ReadonlySet<string>;
  definitions: JsonSchemaDefinitions;
  additionalExcludedFieldNames?: string[];
  definitionNamePrefix?: string;
  relationTargetObjectMetadataById?: RelationTargetObjectMetadataById;
}): Record<string, JSONSchema7> => {
  const properties: Record<string, JSONSchema7> = {};

  for (const field of fields) {
    if (
      shouldExcludeFieldFromAgentToolSchema({
        fieldName: field.name,
        isSystem: field.isSystem,
        additionalExcludedFieldNames,
      }) ||
      unreadableFieldMetadataIds?.has(field.id)
    ) {
      continue;
    }

    const fieldFilter = generateFieldFilterJsonSchema({
      field,
      definitions,
      definitionNamePrefix,
    });

    if (isDefined(fieldFilter)) {
      const propertyName = isMorphOrRelationFlatFieldMetadata(field)
        ? computeMorphOrRelationFieldJoinColumnName({ name: field.name })
        : field.name;

      properties[propertyName] = fieldFilter;
    }

    const relationFilter = buildRelationFilterProperty({
      field,
      definitions,
      relationTargetObjectMetadataById,
    });

    if (isDefined(relationFilter)) {
      properties[field.name] = relationFilter;
    }
  }

  return properties;
};

// Built without relation targets: the server only traverses one relation hop.
// Logical operators stay undescribed: the root filter already describes them.
const referenceRelationTargetRecordFilter = ({
  relationTarget,
  definitions,
}: {
  relationTarget: RelationTargetObjectMetadataForToolSchema;
  definitions: JsonSchemaDefinitions;
}): JSONSchema7 => {
  const definitionNamePrefix = `${relationTarget.nameSingular}_`;
  const name = `${definitionNamePrefix}${RECORD_FILTER_NAME}`;
  const reference: JSONSchema7 = { $ref: `#/$defs/${name}` };

  if (isDefined(definitions[name])) {
    return reference;
  }

  return referenceJsonSchemaDefinition({
    definitions,
    name,
    schema: {
      type: 'object',
      properties: {
        ...buildRecordFilterProperties({
          fields: relationTarget.fields,
          unreadableFieldMetadataIds: relationTarget.unreadableFieldMetadataIds,
          definitions,
          definitionNamePrefix,
        }),
        ...buildLogicalFilterProperties({
          recordFilterReference: reference,
          isDescribed: false,
        }),
      },
    },
  });
};

export const generateRecordFilterJsonSchema = ({
  objectMetadata,
  unreadableFieldMetadataIds,
  definitions,
  additionalExcludedFieldNames = [],
  relationTargetObjectMetadataById,
}: {
  objectMetadata: Pick<ObjectMetadataForToolSchema, 'fields'>;
  unreadableFieldMetadataIds?: ReadonlySet<string>;
  definitions: JsonSchemaDefinitions;
  additionalExcludedFieldNames?: string[];
  relationTargetObjectMetadataById?: RelationTargetObjectMetadataById;
}): { properties: Record<string, JSONSchema7>; reference: JSONSchema7 } => {
  const reference: JSONSchema7 = { $ref: `#/$defs/${RECORD_FILTER_NAME}` };

  const properties: Record<string, JSONSchema7> = {
    ...buildRecordFilterProperties({
      fields: objectMetadata.fields,
      unreadableFieldMetadataIds,
      definitions,
      additionalExcludedFieldNames,
      relationTargetObjectMetadataById,
    }),
    ...buildLogicalFilterProperties({
      recordFilterReference: reference,
      isDescribed: true,
    }),
  };

  referenceJsonSchemaDefinition({
    definitions,
    name: RECORD_FILTER_NAME,
    schema: { type: 'object', properties },
  });

  return { properties, reference };
};
