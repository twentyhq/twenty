import {
  FieldMetadataType,
  type RecordGqlFields,
  type RecordGqlOperationFilter,
} from 'twenty-shared/types';
import {
  computeRelationGqlFieldJoinColumnName,
  isDefined,
  isEmptyObject,
  isFieldReferenceFilterOperator,
  isPlainObject,
  parseFieldReferenceFilterValue,
} from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isOneToManyRelationField } from '@/object-metadata/utils/isOneToManyRelationField';
import { getRecordGqlOperationFilterFieldEntries } from '@/object-record/record-filter/utils/getRecordGqlOperationFilterFieldEntries';
import { getRelationSubscriptionFilter } from '@/object-record/record-filter/utils/getRelationSubscriptionFilter';
import { isNestedRelationFilter } from '@/object-record/record-filter/utils/isNestedRelationFilter';

const isUnsupportedFilterField = (field: FieldMetadataItem | undefined) =>
  field?.type === FieldMetadataType.MORPH_RELATION ||
  field?.type === FieldMetadataType.TS_VECTOR;

const getReferencedFields = (
  entries: ReturnType<typeof getRecordGqlOperationFilterFieldEntries>,
) =>
  entries
    .flatMap(([, condition]) =>
      isPlainObject(condition) ? Object.entries(condition) : [],
    )
    .filter(([operator]) => isFieldReferenceFilterOperator(operator))
    .map(([, operand]) => parseFieldReferenceFilterValue(operand))
    .filter(isDefined);

type RelationTarget = {
  fields: Set<string>;
  filters: RecordGqlOperationFilter[];
  sourceJoinColumns: Set<string>;
  targetJoinColumns: Set<string>;
};

export const getRecordFilterRelationDependencies = ({
  filter,
  objectMetadataItem,
  objectMetadataItemsByIdMap,
  selectedFields,
}: {
  selectedFields?: RecordGqlFields;
  filter: RecordGqlOperationFilter;
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  objectMetadataItemsByIdMap: ReadonlyMap<
    string,
    Pick<EnrichedObjectMetadataItem, 'fields' | 'nameSingular'>
  >;
}) => {
  const filterFields: RecordGqlFields = {};
  const relatedFields = new Map<string, RecordGqlFields>();
  let canEvaluateFilter = true;
  const sourceFields = new Set<string>();
  const targets = new Map<string, RelationTarget>();

  const filterEntries = getRecordGqlOperationFilterFieldEntries(filter);
  for (const { fieldName } of getReferencedFields(filterEntries)) {
    filterFields[fieldName] = true;
  }

  for (const [name, value] of filterEntries) {
    const field = objectMetadataItem.fields.find((item) => item.name === name);

    if (
      isUnsupportedFilterField(field) ||
      (isDefined(field) &&
        isOneToManyRelationField(field) &&
        !isNestedRelationFilter(value))
    ) {
      canEvaluateFilter = false;
      continue;
    }

    if (
      field?.type !== FieldMetadataType.RELATION ||
      !isNestedRelationFilter(value)
    ) {
      filterFields[name] =
        field?.type === FieldMetadataType.RELATION ? { id: true } : true;
      continue;
    }

    if (!isDefined(field.relation)) {
      canEvaluateFilter = false;
      continue;
    }

    const target = objectMetadataItemsByIdMap.get(
      field.relation.targetObjectMetadata.id,
    );

    if (!isDefined(target)) {
      canEvaluateFilter = false;
      continue;
    }

    const dependency: RelationTarget = targets.get(target.nameSingular) ?? {
      fields: new Set(),
      filters: [],
      sourceJoinColumns: new Set(),
      targetJoinColumns: new Set(),
    };

    targets.set(target.nameSingular, dependency);
    dependency.filters.push(
      getRelationSubscriptionFilter({ filter: value, target }),
    );

    const isOneToMany = isOneToManyRelationField(field);
    const relationName = isOneToMany
      ? field.relation.targetFieldMetadata.name
      : field.name;
    const joinColumn = computeRelationGqlFieldJoinColumnName({
      name: relationName,
    });
    const joinFields = isOneToMany ? dependency.fields : sourceFields;
    const joinColumns = isOneToMany
      ? dependency.targetJoinColumns
      : dependency.sourceJoinColumns;

    joinFields.add(relationName);
    joinFields.add(joinColumn);
    joinColumns.add(joinColumn);

    const nestedFields: RecordGqlFields = relatedFields.get(name) ?? {
      id: true,
      updatedAt: true,
    };
    if (
      !isOneToMany ||
      !isDefined(selectedFields) ||
      isDefined(selectedFields[name])
    ) {
      relatedFields.set(name, nestedFields);
    }

    const joinSelection = isOneToMany ? nestedFields : filterFields;
    joinSelection[joinColumn] = true;

    const entries = getRecordGqlOperationFilterFieldEntries(value);

    for (const [fieldName] of entries) {
      dependency.fields.add(fieldName);
      const nestedField = target.fields.find((item) => item.name === fieldName);

      if (
        nestedField?.type === FieldMetadataType.RELATION ||
        isUnsupportedFilterField(nestedField)
      ) {
        canEvaluateFilter = false;
        continue;
      }

      nestedFields[fieldName] = true;
    }

    for (const reference of getReferencedFields(entries)) {
      const isParent = isDefined(reference.relationFieldName);
      const fields = isParent ? sourceFields : dependency.fields;
      const selection = isParent ? filterFields : nestedFields;
      fields.add(reference.fieldName);
      selection[reference.fieldName] = true;
    }
  }

  const subscriptions = [...targets].map(
    ([objectNameSingular, { filters, ...dependency }]) => ({
      ...dependency,
      objectNameSingular,
      filter: filters.some(isEmptyObject) ? {} : { or: filters },
    }),
  );

  return {
    sourceFields,
    subscriptions,
    filterFields: canEvaluateFilter
      ? { ...filterFields, ...Object.fromEntries(relatedFields) }
      : undefined,
  };
};
