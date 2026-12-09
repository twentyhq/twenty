import {
  isDefined,
  isFieldReferenceFilterOperator,
  isPlainObject,
  parseFieldReferenceFilterValue,
} from 'twenty-shared/utils';

export const getRootFilterFieldNames = (
  filter: unknown,
  { shouldIncludeFieldReferences = false } = {},
): string[] => {
  if (Array.isArray(filter)) {
    return filter.flatMap((item) =>
      getRootFilterFieldNames(item, { shouldIncludeFieldReferences }),
    );
  }

  if (!isPlainObject(filter)) {
    return [];
  }

  return Object.entries(filter).flatMap(([key, value]) => {
    if (key === 'and' || key === 'or' || key === 'not') {
      return getRootFilterFieldNames(value, { shouldIncludeFieldReferences });
    }

    if (shouldIncludeFieldReferences && isPlainObject(value)) {
      const operator = Object.keys(value).find(isFieldReferenceFilterOperator);
      const reference = isDefined(operator)
        ? parseFieldReferenceFilterValue(value[operator])
        : undefined;

      if (isDefined(reference) && !isDefined(reference.relationFieldName)) {
        return [key, reference.fieldName];
      }
    }

    return [key];
  });
};
