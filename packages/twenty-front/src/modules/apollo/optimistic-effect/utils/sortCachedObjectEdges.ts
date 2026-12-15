import { type Reference, type StoreObject } from '@apollo/client';
import { type FieldFunctionOptions } from '@apollo/client/cache';
import { isNonEmptyString, isNumber, isString } from '@sniptt/guards';

import { type OrderByObjectMetadataItem } from '@/apollo/optimistic-effect/types/OrderByObjectMetadataItem';
import { getSelectOptionsForOrderByFieldPath } from '@/apollo/optimistic-effect/utils/getSelectOptionsForOrderByFieldPath';
import { type RecordGqlRefEdge } from '@/object-record/cache/types/RecordGqlRefEdge';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  type OrderBy,
  type RecordGqlOperationOrderBy,
} from 'twenty-shared/types';
import { compareSelectOptionValues, isDefined } from 'twenty-shared/utils';
import { sortAsc, sortNullsFirst, sortNullsLast } from '~/utils/sort';

type SortCriterion = {
  fieldPath: string[];
  direction: OrderBy;
};

type SelectOptions = ReturnType<typeof getSelectOptionsForOrderByFieldPath>;

type ScalarFieldValue = string | number;

type CachedFieldValue = ScalarFieldValue | readonly ScalarFieldValue[] | null;

const extractSortCriteria = (
  orderBy: RecordGqlOperationOrderBy[number],
  parentPath: string[] = [],
): SortCriterion[] =>
  Object.entries(orderBy).flatMap(([fieldName, value]) => {
    const fieldPath = [...parentPath, fieldName];

    return isNonEmptyString(value)
      ? [{ fieldPath, direction: value }]
      : extractSortCriteria(value, fieldPath);
  });

const isScalarFieldValue = (value: unknown): value is ScalarFieldValue =>
  isString(value) || isNumber(value);

// Postgres compares arrays element by element, a shorter prefix first
const compareArrays = (
  valuesA: readonly ScalarFieldValue[],
  valuesB: readonly ScalarFieldValue[],
  compareElements: (
    valueA: ScalarFieldValue,
    valueB: ScalarFieldValue,
  ) => number,
): number => {
  const sharedLength = Math.min(valuesA.length, valuesB.length);

  for (let index = 0; index < sharedLength; index++) {
    const elementComparison = compareElements(valuesA[index], valuesB[index]);

    if (elementComparison !== 0) {
      return elementComparison;
    }
  }

  return valuesA.length - valuesB.length;
};

// The server sorts select enums by option position, falling back to value order for unknown options
const compareScalarValues = (
  valueA: ScalarFieldValue,
  valueB: ScalarFieldValue,
  selectOptions: SelectOptions,
): number => {
  const optionPositionComparison =
    isDefined(selectOptions) && isString(valueA) && isString(valueB)
      ? compareSelectOptionValues({
          value: valueA,
          comparisonValue: valueB,
          options: selectOptions,
        })
      : null;

  return optionPositionComparison ?? sortAsc(valueA, valueB);
};

const compareNonNullFieldValues = ({
  fieldValueA,
  fieldValueB,
  isAsc,
  selectOptions,
}: {
  fieldValueA: NonNullable<CachedFieldValue>;
  fieldValueB: NonNullable<CachedFieldValue>;
  isAsc: boolean;
  selectOptions: SelectOptions;
}): number => {
  const compareElements = (
    valueA: ScalarFieldValue,
    valueB: ScalarFieldValue,
  ) => compareScalarValues(valueA, valueB, selectOptions);

  const ascendingComparison = isScalarFieldValue(fieldValueA)
    ? isScalarFieldValue(fieldValueB)
      ? compareElements(fieldValueA, fieldValueB)
      : 0
    : isScalarFieldValue(fieldValueB)
      ? 0
      : compareArrays(fieldValueA, fieldValueB, compareElements);

  return isAsc ? ascendingComparison : -ascendingComparison;
};

export const sortCachedObjectEdges = ({
  edges,
  orderBy,
  readCacheField,
  objectMetadataItem,
  objectMetadataItems,
}: {
  edges: RecordGqlRefEdge[];
  orderBy: RecordGqlOperationOrderBy;
  readCacheField: FieldFunctionOptions['readField'];
  objectMetadataItem: Pick<OrderByObjectMetadataItem, 'fields'>;
  objectMetadataItems: OrderByObjectMetadataItem[];
}) => {
  const sortCriteria = orderBy
    .flatMap((criterion) => extractSortCriteria(criterion))
    .map((criterion) => ({
      ...criterion,
      selectOptions: getSelectOptionsForOrderByFieldPath({
        fieldPath: criterion.fieldPath,
        objectMetadataItem,
        objectMetadataItems,
      }),
    }));

  if (sortCriteria.length === 0) {
    return edges;
  }

  const readFieldValueToSort = (
    edge: RecordGqlRefEdge,
    fieldPath: string[],
  ): CachedFieldValue => {
    let value: Reference | StoreObject | CachedFieldValue = edge.node;

    for (const fieldName of fieldPath) {
      if (!isDefined(value)) {
        return null;
      }

      value =
        readCacheField<Reference | StoreObject | CachedFieldValue>(
          fieldName,
          value as Reference | StoreObject,
        ) ?? null;
    }

    return value as CachedFieldValue;
  };

  return [...edges].sort((edgeA, edgeB) => {
    for (const { fieldPath, direction, selectOptions } of sortCriteria) {
      const fieldValueA = readFieldValueToSort(edgeA, fieldPath);
      const fieldValueB = readFieldValueToSort(edgeB, fieldPath);
      const isAsc = direction.startsWith(doNotTranslate('Asc'));
      const isNullsFirst = direction.endsWith('NullsFirst');
      const comparison =
        fieldValueA === null || fieldValueB === null
          ? isNullsFirst
            ? sortNullsFirst(fieldValueA, fieldValueB)
            : sortNullsLast(fieldValueA, fieldValueB)
          : compareNonNullFieldValues({
              fieldValueA,
              fieldValueB,
              isAsc,
              selectOptions,
            });

      if (comparison !== 0) {
        return comparison;
      }
    }

    return 0;
  });
};
