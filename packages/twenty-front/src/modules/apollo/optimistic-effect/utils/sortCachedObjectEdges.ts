import { type Reference, type StoreObject } from '@apollo/client';
import { type FieldFunctionOptions } from '@apollo/client/cache';
import { isNonEmptyString, isString } from '@sniptt/guards';

import { getSelectOptionsForOrderByFieldPath } from '@/apollo/optimistic-effect/utils/getSelectOptionsForOrderByFieldPath';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordGqlRefEdge } from '@/object-record/cache/types/RecordGqlRefEdge';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  type OrderBy,
  type RecordGqlOperationOrderBy,
} from 'twenty-shared/types';
import { compareSelectOptionValues, isDefined } from 'twenty-shared/utils';
import { sortAsc, sortDesc, sortNullsFirst, sortNullsLast } from '~/utils/sort';

type SortCriterion = {
  fieldPath: string[];
  direction: OrderBy;
};

type CachedFieldValue = string | number | readonly string[] | null;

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

// The server sorts select enums by option position, and multi-select arrays element by element
const compareByOptionPosition = ({
  fieldValueA,
  fieldValueB,
  options,
}: {
  fieldValueA: NonNullable<CachedFieldValue>;
  fieldValueB: NonNullable<CachedFieldValue>;
  options: FieldMetadataItemOption[];
}): number | null => {
  if (isString(fieldValueA) && isString(fieldValueB)) {
    return compareSelectOptionValues({
      value: fieldValueA,
      comparisonValue: fieldValueB,
      options,
    });
  }

  if (!Array.isArray(fieldValueA) || !Array.isArray(fieldValueB)) {
    return null;
  }

  const sharedLength = Math.min(fieldValueA.length, fieldValueB.length);

  for (let index = 0; index < sharedLength; index++) {
    const elementComparison = compareSelectOptionValues({
      value: fieldValueA[index],
      comparisonValue: fieldValueB[index],
      options,
    });

    if (elementComparison !== 0) {
      return elementComparison;
    }
  }

  return fieldValueA.length - fieldValueB.length;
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
  selectOptions: FieldMetadataItemOption[] | undefined;
}): number => {
  const optionPositionComparison = isDefined(selectOptions)
    ? compareByOptionPosition({
        fieldValueA,
        fieldValueB,
        options: selectOptions,
      })
    : null;

  if (isDefined(optionPositionComparison)) {
    return isAsc ? optionPositionComparison : -optionPositionComparison;
  }

  const sortableValueA = fieldValueA as string | number;
  const sortableValueB = fieldValueB as string | number;

  return isAsc
    ? sortAsc(sortableValueA, sortableValueB)
    : sortDesc(sortableValueA, sortableValueB);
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
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectMetadataItems: EnrichedObjectMetadataItem[];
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
