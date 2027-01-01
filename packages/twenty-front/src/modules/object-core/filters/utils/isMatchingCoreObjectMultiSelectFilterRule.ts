import { ViewFilterOperand, type StepFilter } from 'twenty-shared/types';
import { parseJson } from 'twenty-shared/utils';

export const isMatchingCoreObjectMultiSelectFilterRule = ({
  values,
  stepFilter,
}: {
  values: string[];
  stepFilter: Pick<StepFilter, 'operand' | 'value'>;
}): boolean => {
  const parsedValue = parseJson<unknown>(stepFilter.value);
  const filterValues = Array.isArray(parsedValue) ? parsedValue : [];
  const hasFilterValue = values.some((value) => filterValues.includes(value));

  switch (stepFilter.operand) {
    case ViewFilterOperand.CONTAINS:
      return hasFilterValue;
    case ViewFilterOperand.DOES_NOT_CONTAIN:
      return !hasFilterValue;
    case ViewFilterOperand.IS_EMPTY:
      return values.length === 0;
    case ViewFilterOperand.IS_NOT_EMPTY:
      return values.length > 0;
    default:
      return true;
  }
};
