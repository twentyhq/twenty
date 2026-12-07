import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { RECORD_FILTER_OPERATOR_NAMES } from 'src/engine/core-modules/record-crud/constants/record-filter-operator-names.constant';

type RecordFilter = Record<string, unknown>;

const isSplittableFieldFilter = (value: unknown): value is RecordFilter => {
  if (!isPlainObject(value) || value.is === 'NULL') {
    return false;
  }

  const operators = Object.entries(value);

  if (operators.length < 2) {
    return false;
  }

  return operators.every(
    ([operatorName, operatorValue]) =>
      RECORD_FILTER_OPERATOR_NAMES.has(operatorName) &&
      !isPlainObject(operatorValue),
  );
};

const splitNestedFilter = (nestedFilter: unknown): unknown =>
  isPlainObject(nestedFilter)
    ? splitFieldFiltersWithSeveralOperators(nestedFilter)
    : nestedFilter;

export const splitFieldFiltersWithSeveralOperators = (
  filter: RecordFilter,
): RecordFilter => {
  const remainingFilter: RecordFilter = {};
  const singleOperatorFilters: RecordFilter[] = [];

  for (const [key, value] of Object.entries(filter)) {
    if ((key === 'and' || key === 'or') && Array.isArray(value)) {
      remainingFilter[key] = value.map(splitNestedFilter);
      continue;
    }

    if (key === 'not') {
      remainingFilter[key] = splitNestedFilter(value);
      continue;
    }

    if (!isSplittableFieldFilter(value)) {
      remainingFilter[key] = value;
      continue;
    }

    for (const [operatorName, operatorValue] of Object.entries(value)) {
      singleOperatorFilters.push({ [key]: { [operatorName]: operatorValue } });
    }
  }

  if (singleOperatorFilters.length === 0) {
    return remainingFilter;
  }

  const existingAndFilters = remainingFilter.and;

  if (isDefined(existingAndFilters) && !Array.isArray(existingAndFilters)) {
    return filter;
  }

  return {
    ...remainingFilter,
    and: [...(existingAndFilters ?? []), ...singleOperatorFilters],
  };
};
