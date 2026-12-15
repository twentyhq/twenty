import { type Reference, type StoreObject } from '@apollo/client';
import { type FieldFunctionOptions } from '@apollo/client/cache';
import { isNonEmptyString, isNumber, isString } from '@sniptt/guards';

import { type OrderByObjectMetadataItem } from '@/apollo/optimistic-effect/types/OrderByObjectMetadataItem';
import {
  getOrderByLeafFieldForFieldPath,
  type OrderByLeafField,
} from '@/apollo/optimistic-effect/utils/getOrderByLeafFieldForFieldPath';
import { type RecordGqlRefEdge } from '@/object-record/cache/types/RecordGqlRefEdge';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  FieldMetadataType,
  type OrderBy,
  type RecordGqlOperationOrderBy,
} from 'twenty-shared/types';
import {
  compareSelectOptionValues,
  compareTextValues,
  isDefined,
} from 'twenty-shared/utils';
import { sortAsc, sortNullsFirst, sortNullsLast } from '~/utils/sort';

type SortCriterion = {
  fieldPath: string[];
  direction: OrderBy;
};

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

type CompareScalarValues = (
  valueA: ScalarFieldValue,
  valueB: ScalarFieldValue,
) => number;

// Postgres compares arrays element by element, a shorter prefix first
const compareArrays = ({
  valuesA,
  valuesB,
  compareElements,
}: {
  valuesA: readonly ScalarFieldValue[];
  valuesB: readonly ScalarFieldValue[];
  compareElements: CompareScalarValues;
}): number => {
  const sharedLength = Math.min(valuesA.length, valuesB.length);

  for (let index = 0; index < sharedLength; index++) {
    const elementComparison = compareElements(valuesA[index], valuesB[index]);

    if (elementComparison !== 0) {
      return elementComparison;
    }
  }

  return valuesA.length - valuesB.length;
};

const isSelectFieldType = (fieldType: FieldMetadataType | undefined) =>
  fieldType === FieldMetadataType.SELECT ||
  fieldType === FieldMetadataType.MULTI_SELECT;

// Mirrors the server ORDER BY: select enums by option position (value order for unknown options),
// text in the server's text collation
const compareScalarValues = ({
  valueA,
  valueB,
  leafField,
}: {
  valueA: ScalarFieldValue;
  valueB: ScalarFieldValue;
  leafField: OrderByLeafField | undefined;
}): number => {
  if (!isString(valueA) || !isString(valueB)) {
    return sortAsc(valueA, valueB);
  }

  const optionPositionComparison =
    isSelectFieldType(leafField?.type) && isDefined(leafField?.options)
      ? compareSelectOptionValues({
          value: valueA,
          comparisonValue: valueB,
          options: leafField.options,
        })
      : null;

  if (isDefined(optionPositionComparison)) {
    return optionPositionComparison;
  }

  return leafField?.type === FieldMetadataType.TEXT
    ? compareTextValues(valueA, valueB)
    : sortAsc(valueA, valueB);
};

const compareNonNullFieldValuesAscending = ({
  fieldValueA,
  fieldValueB,
  leafField,
}: {
  fieldValueA: NonNullable<CachedFieldValue>;
  fieldValueB: NonNullable<CachedFieldValue>;
  leafField: OrderByLeafField | undefined;
}): number => {
  const compareElements: CompareScalarValues = (valueA, valueB) =>
    compareScalarValues({ valueA, valueB, leafField });

  if (isScalarFieldValue(fieldValueA) && isScalarFieldValue(fieldValueB)) {
    return compareElements(fieldValueA, fieldValueB);
  }

  if (isScalarFieldValue(fieldValueA) || isScalarFieldValue(fieldValueB)) {
    return 0;
  }

  return compareArrays({
    valuesA: fieldValueA,
    valuesB: fieldValueB,
    compareElements,
  });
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
      leafField: getOrderByLeafFieldForFieldPath({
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
    for (const { fieldPath, direction, leafField } of sortCriteria) {
      const fieldValueA = readFieldValueToSort(edgeA, fieldPath);
      const fieldValueB = readFieldValueToSort(edgeB, fieldPath);
      const isAsc = direction.startsWith(doNotTranslate('Asc'));
      const isNullsFirst = direction.endsWith('NullsFirst');
      const comparison =
        fieldValueA === null || fieldValueB === null
          ? isNullsFirst
            ? sortNullsFirst(fieldValueA, fieldValueB)
            : sortNullsLast(fieldValueA, fieldValueB)
          : (isAsc ? 1 : -1) *
            compareNonNullFieldValuesAscending({
              fieldValueA,
              fieldValueB,
              leafField,
            });

      if (comparison !== 0) {
        return comparison;
      }
    }

    return 0;
  });
};
