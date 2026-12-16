import {
  FieldMetadataType,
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
import { isOneToManyRelationField } from '@/object-metadata/utils/isOneToManyRelationField';
import { getRecordGqlOperationFilterFieldEntries } from '@/object-record/record-filter/utils/getRecordGqlOperationFilterFieldEntries';
import { getRelationSubscriptionFilter } from '@/object-record/record-filter/utils/getRelationSubscriptionFilter';
import { isNestedRelationFilter } from '@/object-record/record-filter/utils/isNestedRelationFilter';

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
}: {
  filter: RecordGqlOperationFilter;
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  objectMetadataItemsByIdMap: ReadonlyMap<
    string,
    Pick<EnrichedObjectMetadataItem, 'fields' | 'nameSingular'>
  >;
}) => {
  const sourceFields = new Set<string>();
  const targets = new Map<string, RelationTarget>();

  for (const [name, value] of getRecordGqlOperationFilterFieldEntries(filter)) {
    if (!isNestedRelationFilter(value)) {
      continue;
    }

    const field = objectMetadataItem.fields.find(
      (item) => item.name === name && item.type === FieldMetadataType.RELATION,
    );

    if (!isDefined(field?.relation)) {
      continue;
    }

    const target = objectMetadataItemsByIdMap.get(
      field.relation.targetObjectMetadata.id,
    );

    if (!isDefined(target)) {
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

    const entries = getRecordGqlOperationFilterFieldEntries(value);

    for (const [fieldName] of entries) {
      dependency.fields.add(fieldName);
    }

    const references = entries
      .flatMap(([, condition]) =>
        isPlainObject(condition) ? Object.entries(condition) : [],
      )
      .filter(([operator]) => isFieldReferenceFilterOperator(operator))
      .map(([, operand]) => parseFieldReferenceFilterValue(operand))
      .filter(isDefined);

    for (const { relationFieldName, fieldName } of references) {
      const fields = isDefined(relationFieldName)
        ? sourceFields
        : dependency.fields;

      fields.add(fieldName);
    }
  }

  const subscriptions = [...targets].map(
    ([objectNameSingular, { filters, ...dependency }]) => ({
      ...dependency,
      objectNameSingular,
      filter: filters.some(isEmptyObject) ? {} : { or: filters },
    }),
  );

  return { sourceFields, subscriptions };
};
