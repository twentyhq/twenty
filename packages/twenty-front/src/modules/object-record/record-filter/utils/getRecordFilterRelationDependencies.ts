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
import { getRelationIdFieldNames } from '@/object-metadata/utils/getRelationIdFieldNames';
import { isOneToManyRelationField } from '@/object-metadata/utils/isOneToManyRelationField';
import { getFieldMetadataFromGqlField } from '@/object-record/cache/utils/getFieldMetadataFromGqlField';
import { getRecordGqlOperationFilterFieldEntries } from '@/object-record/record-filter/utils/getRecordGqlOperationFilterFieldEntries';
import { getRelationSubscriptionFilter } from '@/object-record/record-filter/utils/getRelationSubscriptionFilter';
import { isNestedRelationFilter } from '@/object-record/record-filter/utils/isNestedRelationFilter';

const canEvaluateFieldFromCache = ({
  objectMetadataItem,
  gqlFieldName,
}: {
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  gqlFieldName: string;
}) => {
  const fieldMetadataItem = getFieldMetadataFromGqlField({
    objectMetadataItem,
    gqlField: gqlFieldName,
  });

  if (!isDefined(fieldMetadataItem)) {
    return false;
  }

  const isJoinColumn =
    getRelationIdFieldNames(fieldMetadataItem).includes(gqlFieldName);

  return (
    isJoinColumn ||
    (fieldMetadataItem.type !== FieldMetadataType.MORPH_RELATION &&
      fieldMetadataItem.type !== FieldMetadataType.TS_VECTOR)
  );
};

const getFieldReferencesFromFilterEntries = (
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
  selectedRecordGqlFields,
}: {
  selectedRecordGqlFields?: RecordGqlFields;
  filter: RecordGqlOperationFilter;
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  objectMetadataItemsByIdMap: ReadonlyMap<
    string,
    Pick<EnrichedObjectMetadataItem, 'fields' | 'nameSingular'>
  >;
}) => {
  const gqlFieldsNeededByFilter: RecordGqlFields = {};
  const relatedGqlFieldsByRelationName = new Map<string, RecordGqlFields>();
  let canEvaluateFilterFromCache = true;
  const sourceFields = new Set<string>();
  const targets = new Map<string, RelationTarget>();

  const listFilterEntries = getRecordGqlOperationFilterFieldEntries(filter);
  for (const { fieldName } of getFieldReferencesFromFilterEntries(
    listFilterEntries,
  )) {
    gqlFieldsNeededByFilter[fieldName] = true;
  }

  for (const [name, value] of listFilterEntries) {
    const field = objectMetadataItem.fields.find((item) => item.name === name);

    if (
      !canEvaluateFieldFromCache({ objectMetadataItem, gqlFieldName: name }) ||
      (isDefined(field) &&
        isOneToManyRelationField(field) &&
        !isNestedRelationFilter(value))
    ) {
      canEvaluateFilterFromCache = false;
      continue;
    }

    if (
      field?.type !== FieldMetadataType.RELATION ||
      !isNestedRelationFilter(value)
    ) {
      gqlFieldsNeededByFilter[name] =
        field?.type === FieldMetadataType.RELATION ? { id: true } : true;
      continue;
    }

    if (!isDefined(field.relation)) {
      canEvaluateFilterFromCache = false;
      continue;
    }

    const target = objectMetadataItemsByIdMap.get(
      field.relation.targetObjectMetadata.id,
    );

    if (!isDefined(target)) {
      canEvaluateFilterFromCache = false;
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

    const relatedGqlFieldsNeededByFilter: RecordGqlFields =
      relatedGqlFieldsByRelationName.get(name) ?? {
        id: true,
        updatedAt: true,
      };
    if (
      !isOneToMany ||
      !isDefined(selectedRecordGqlFields) ||
      isDefined(selectedRecordGqlFields[name])
    ) {
      relatedGqlFieldsByRelationName.set(name, relatedGqlFieldsNeededByFilter);
    }

    const gqlFieldsHoldingJoinColumn = isOneToMany
      ? relatedGqlFieldsNeededByFilter
      : gqlFieldsNeededByFilter;
    gqlFieldsHoldingJoinColumn[joinColumn] = true;

    const entries = getRecordGqlOperationFilterFieldEntries(value);

    for (const [fieldName] of entries) {
      dependency.fields.add(fieldName);
      const relatedFieldMetadataItem = target.fields.find(
        (item) => item.name === fieldName,
      );

      if (
        relatedFieldMetadataItem?.type === FieldMetadataType.RELATION ||
        !canEvaluateFieldFromCache({
          objectMetadataItem: target,
          gqlFieldName: fieldName,
        })
      ) {
        canEvaluateFilterFromCache = false;
        continue;
      }

      relatedGqlFieldsNeededByFilter[fieldName] = true;
    }

    for (const reference of getFieldReferencesFromFilterEntries(entries)) {
      const isReferencingListedRecord = isDefined(reference.relationFieldName);
      const fields = isReferencingListedRecord
        ? sourceFields
        : dependency.fields;
      const gqlFields = isReferencingListedRecord
        ? gqlFieldsNeededByFilter
        : relatedGqlFieldsNeededByFilter;
      fields.add(reference.fieldName);
      gqlFields[reference.fieldName] = true;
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
    gqlFieldsNeededByFilter: canEvaluateFilterFromCache
      ? {
          ...gqlFieldsNeededByFilter,
          ...Object.fromEntries(relatedGqlFieldsByRelationName),
        }
      : undefined,
  };
};
