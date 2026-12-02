import Fuse from 'fuse.js';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { isNull, isObject } from '@sniptt/guards';
import { type CommonSelectedFields } from 'src/engine/api/common/types/common-selected-fields-result.type';
import { ObjectRecordFilter } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { buildUnselectableRelationWarningsByFieldName } from 'src/engine/core-modules/record-crud/utils/build-unselectable-relation-warnings.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { isDefined } from 'twenty-shared/utils';

const SEARCH_VECTOR_FIELD = 'searchVector';
const LOGICAL_OPERATORS = new Set(['and', 'or', 'not']);

const SUB_FIELDS_TO_EXCLUDE_BY_FIELD_TYPE: Partial<
  Record<FieldMetadataType, Set<string>>
> = {
  [FieldMetadataType.RICH_TEXT]: new Set(['blocknote', 'tiptap']),
};

const buildSelectedField = ({
  rawSelect,
  filterFieldNames,
  orderByFieldNames,
  allSelectableFieldNames,
  labelIdentifierFieldName,
  objectName,
  selectableRelationFieldNames,
  oneToManyRelationFieldNames,
  unselectableRelationWarningsByFieldName,
}: {
  rawSelect: string[];
  filterFieldNames: string[];
  orderByFieldNames: string[];
  allSelectableFieldNames: string[];
  labelIdentifierFieldName: string;
  objectName: string;
  selectableRelationFieldNames: string[];
  oneToManyRelationFieldNames: ReadonlySet<string>;
  unselectableRelationWarningsByFieldName: Map<string, string>;
}): { select: string[]; relationSelect: string[]; warnings: string[] } => {
  const cleanFieldNames = allSelectableFieldNames.filter(
    (name) => name !== SEARCH_VECTOR_FIELD,
  );

  const implicitFields = [
    'id',
    labelIdentifierFieldName,
    ...filterFieldNames,
    ...orderByFieldNames,
  ].filter(
    (name) =>
      cleanFieldNames.includes(name) &&
      !selectableRelationFieldNames.includes(name),
  );

  // One-to-many lists hold up to 60 summaries each and would push a wildcard
  // list result past the chat inline budget, so they come only when named
  if (rawSelect.includes('*')) {
    return {
      select: cleanFieldNames.filter(
        (name) => !oneToManyRelationFieldNames.has(name),
      ),
      relationSelect: selectableRelationFieldNames.filter(
        (name) =>
          !oneToManyRelationFieldNames.has(name) || rawSelect.includes(name),
      ),
      warnings: [],
    };
  }

  const warnings: string[] = [];
  const validFields: string[] = [...implicitFields];
  const relationSelect: string[] = [];

  for (const requestedName of rawSelect) {
    if (implicitFields.includes(requestedName)) {
      continue;
    }

    // Relation names are checked before scalars: ONE_TO_MANY fields are also
    // listed as selectable booleans, which the query parser cannot resolve
    if (selectableRelationFieldNames.includes(requestedName)) {
      relationSelect.push(requestedName);
      continue;
    }

    const unselectableRelationWarning =
      unselectableRelationWarningsByFieldName.get(requestedName);

    if (isDefined(unselectableRelationWarning)) {
      warnings.push(unselectableRelationWarning);
      continue;
    }

    if (cleanFieldNames.includes(requestedName)) {
      validFields.push(requestedName);
      continue;
    }

    const suggestions = findSimilarFieldNames(requestedName, [
      ...cleanFieldNames,
      ...selectableRelationFieldNames,
    ]);
    const hint =
      suggestions.length > 0
        ? ` Did you mean: ${suggestions.map((s) => `'${s}'`).join(', ')}?`
        : '';

    warnings.push(
      `Field '${requestedName}' not found on ${objectName}.${hint}`,
    );
  }

  return {
    select: [...new Set(validFields)],
    relationSelect: [...new Set(relationSelect)],
    warnings,
  };
};

const extractFilterFieldNames = (
  filter:
    | Record<string, unknown>
    | Record<string, unknown>[]
    | Partial<ObjectRecordFilter>
    | Partial<ObjectRecordFilter>[]
    | undefined,
): string[] => {
  if (Array.isArray(filter)) {
    return filter.flatMap((filterItem) => extractFilterFieldNames(filterItem));
  }

  if (!isDefined(filter)) {
    return [];
  }

  return Object.entries(filter).flatMap(([key, value]) => {
    if (LOGICAL_OPERATORS.has(key)) {
      return extractFilterFieldNames(
        value as Record<string, unknown> | Record<string, unknown>[],
      );
    }

    return [key];
  });
};

const extractOrderByFieldNames = (orderBy: unknown): string[] => {
  if (!Array.isArray(orderBy)) {
    return [];
  }

  return orderBy.flatMap((item) => (isObject(item) ? Object.keys(item) : []));
};

const buildSelectedFieldsOverride = (
  select: string[],
  allSelectableFields: CommonSelectedFields['fields'],
  fieldNameToType: Map<string, FieldMetadataType>,
): CommonSelectedFields['fields'] => {
  const fieldsToInclude = new Set([...select, 'id']);

  const fieldsToProcess = Object.fromEntries(
    Object.entries(allSelectableFields).filter(([fieldName]) =>
      fieldsToInclude.has(fieldName),
    ),
  );

  return stripSubFieldsByType(fieldsToProcess, fieldNameToType);
};

export const buildEffectiveSelectedFields = ({
  select,
  filter,
  orderBy,
  objectName,
  flatObjectMetadata,
  flatFieldMetadataMaps,
  flatObjectMetadataMaps,
  selectedFields,
  selectableRelationFields,
  unreadableFieldMetadataIds,
}: {
  select: string[];
  filter?:
    | Record<string, unknown>
    | Record<string, unknown>[]
    | Partial<ObjectRecordFilter>
    | Partial<ObjectRecordFilter>[];
  orderBy: unknown;
  objectName: string;
  flatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  selectedFields: CommonSelectedFields;
  selectableRelationFields: CommonSelectedFields['relations'];
  unreadableFieldMetadataIds: ReadonlySet<string>;
}): { effectiveSelectedFields: CommonSelectedFields; warnings: string[] } => {
  const filterFieldNames = extractFilterFieldNames(filter);
  const orderByFieldNames = extractOrderByFieldNames(orderBy);

  const labelIdentifierField = flatObjectMetadata.labelIdentifierFieldMetadataId
    ? findFlatEntityByIdInFlatEntityMaps({
        flatEntityMaps: flatFieldMetadataMaps,
        flatEntityId: flatObjectMetadata.labelIdentifierFieldMetadataId,
      })
    : undefined;

  const labelIdentifierFieldName = labelIdentifierField?.name ?? 'id';

  const unselectableRelationWarningsByFieldName =
    buildUnselectableRelationWarningsByFieldName({
      objectName,
      flatObjectMetadata,
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
      selectableRelationFields,
      unreadableFieldMetadataIds,
    });

  const {
    select: cleanSelect,
    relationSelect,
    warnings,
  } = buildSelectedField({
    rawSelect: select,
    filterFieldNames,
    orderByFieldNames,
    allSelectableFieldNames: Object.keys(selectedFields.fields),
    labelIdentifierFieldName,
    objectName,
    selectableRelationFieldNames: Object.keys(selectableRelationFields),
    oneToManyRelationFieldNames: buildOneToManyRelationFieldNames(
      flatObjectMetadata,
      flatFieldMetadataMaps,
    ),
    unselectableRelationWarningsByFieldName,
  });

  const fieldNameToType = buildFieldNameToTypeMap(
    flatObjectMetadata,
    flatFieldMetadataMaps,
  );

  const selectedRelationFields: CommonSelectedFields['relations'] = {};

  for (const fieldName of relationSelect) {
    const fieldValue = selectableRelationFields[fieldName];

    if (isDefined(fieldValue)) {
      selectedRelationFields[fieldName] = fieldValue;
    }
  }

  return {
    effectiveSelectedFields: {
      fields: buildSelectedFieldsOverride(
        cleanSelect.filter((fieldName) => !relationSelect.includes(fieldName)),
        selectedFields.fields,
        fieldNameToType,
      ),
      aggregates: [],
      relations: selectedRelationFields,
    },
    warnings,
  };
};

const buildFieldNameToTypeMap = (
  flatObjectMetadata: FlatObjectMetadata,
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>,
): Map<string, FieldMetadataType> => {
  const map = new Map<string, FieldMetadataType>();

  for (const fieldId of flatObjectMetadata.fieldIds) {
    const field = findFlatEntityByIdInFlatEntityMaps({
      flatEntityMaps: flatFieldMetadataMaps,
      flatEntityId: fieldId,
    });

    if (isDefined(field)) {
      map.set(field.name, field.type);
    }
  }

  return map;
};

const buildOneToManyRelationFieldNames = (
  flatObjectMetadata: FlatObjectMetadata,
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>,
): Set<string> => {
  const oneToManyRelationFieldNames = new Set<string>();

  for (const fieldId of flatObjectMetadata.fieldIds) {
    const field = findFlatEntityByIdInFlatEntityMaps({
      flatEntityMaps: flatFieldMetadataMaps,
      flatEntityId: fieldId,
    });

    if (
      isDefined(field) &&
      isMorphOrRelationFlatFieldMetadata(field) &&
      field.settings.relationType === RelationType.ONE_TO_MANY
    ) {
      oneToManyRelationFieldNames.add(field.name);
    }
  }

  return oneToManyRelationFieldNames;
};

const stripSubFieldsByType = (
  fields: CommonSelectedFields['fields'],
  fieldNameToType: Map<string, FieldMetadataType>,
): CommonSelectedFields['fields'] => {
  const result: CommonSelectedFields['fields'] = {};

  for (const [fieldName, fieldValue] of Object.entries(fields)) {
    result[fieldName] = stripFieldSubFieldsByType(
      fieldName,
      fieldValue,
      fieldNameToType,
    );
  }

  return result;
};

const stripFieldSubFieldsByType = (
  fieldName: string,
  fieldValue: boolean | Record<string, boolean>,
  fieldNameToType: Map<string, FieldMetadataType>,
): boolean | Record<string, boolean> => {
  if (!isObject(fieldValue) || isNull(fieldValue)) {
    return fieldValue;
  }

  const fieldType = fieldNameToType.get(fieldName);
  const subFieldsToExclude = isDefined(fieldType)
    ? SUB_FIELDS_TO_EXCLUDE_BY_FIELD_TYPE[fieldType]
    : undefined;

  if (!isDefined(subFieldsToExclude)) {
    return fieldValue;
  }

  const stripped: Record<string, boolean> = {};

  for (const [subFieldName, subFieldValue] of Object.entries(fieldValue)) {
    if (!subFieldsToExclude.has(subFieldName)) {
      stripped[subFieldName] = subFieldValue;
    }
  }

  return stripped;
};

const findSimilarFieldNames = (
  name: string,
  fieldNames: string[],
): string[] => {
  const fuse = new Fuse(fieldNames, {
    includeScore: true,
    threshold: 0.4,
  });

  return fuse
    .search(name)
    .slice(0, 3)
    .map((result) => result.item);
};
