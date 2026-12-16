import {
  type Reference,
  type StoreObject,
  type StoreValue,
} from '@apollo/client';
import {
  isArray,
  isBoolean,
  isNonEmptyString,
  isNumber,
  isObject,
  isString,
} from '@sniptt/guards';

import { type OrderByObjectMetadataItem } from '@/apollo/optimistic-effect/types/OrderByObjectMetadataItem';
import { getSelectOptionsForOrderByFieldPath } from '@/apollo/optimistic-effect/utils/getSelectOptionsForOrderByFieldPath';
import { type RecordGqlRefEdge } from '@/object-record/cache/types/RecordGqlRefEdge';
import { type RecordGqlEdge } from '@/object-record/graphql/types/RecordGqlEdge';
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

// The server sorts select enums by option position, falling back to value order for unknown options
const compareScalarValues = ({
  valueA,
  valueB,
  selectOptions,
}: {
  valueA: ScalarFieldValue;
  valueB: ScalarFieldValue;
  selectOptions: SelectOptions;
}): number => {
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

const compareNonNullFieldValuesAscending = ({
  fieldValueA,
  fieldValueB,
  selectOptions,
}: {
  fieldValueA: NonNullable<CachedFieldValue>;
  fieldValueB: NonNullable<CachedFieldValue>;
  selectOptions: SelectOptions;
}): number => {
  const compareElements: CompareScalarValues = (valueA, valueB) =>
    compareScalarValues({ valueA, valueB, selectOptions });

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

export const sortCachedObjectEdges = <
  TEdge extends RecordGqlRefEdge | RecordGqlEdge,
>({
  edges,
  orderBy,
  readCacheField,
  objectMetadataItem,
  objectMetadataItems,
}: {
  edges: TEdge[];
  orderBy: RecordGqlOperationOrderBy;
  readCacheField: (options: {
    fieldName: string;
    from: Reference | StoreObject;
  }) => StoreValue;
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

  const readFieldValueToSort = ({
    edge,
    fieldPath,
  }: {
    edge: TEdge;
    fieldPath: string[];
  }): CachedFieldValue => {
    let value: StoreValue = edge.node;

    for (const fieldName of fieldPath) {
      if (!isObject<StoreObject | Reference, unknown>(value)) {
        return null;
      }

      value = readCacheField({ fieldName, from: value });
    }

    if (isBoolean(value)) {
      return Number(value);
    }

    if (isScalarFieldValue(value)) {
      return value;
    }

    if (isArray(value) && value.every(isScalarFieldValue)) {
      return value;
    }

    return null;
  };

  return [...edges].sort((edgeA, edgeB) => {
    for (const { fieldPath, direction, selectOptions } of sortCriteria) {
      const fieldValueA = readFieldValueToSort({ edge: edgeA, fieldPath });
      const fieldValueB = readFieldValueToSort({ edge: edgeB, fieldPath });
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
              selectOptions,
            });

      if (comparison !== 0) {
        return comparison;
      }
    }

    return 0;
  });
};
