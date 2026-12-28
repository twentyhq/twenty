import { getDateRangeFilterValueFromDateFilterValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterValueFromDateFilterValue';
import {
  instantFilterValueSchema,
  isRecordFilterOperandExpectingValue,
  stringifyDateRangeFilterValue,
} from 'twenty-shared/utils';
import {
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

export const getDashboardDateFilterValueForOperand = ({
  operand,
  value,
  timeZone,
}: {
  operand: ViewFilterOperand;
  value: string;
  timeZone: string;
}): PageLayoutFilterDefaultValue => {
  const isInstantBoundary =
    (operand === ViewFilterOperand.IS_AFTER ||
      operand === ViewFilterOperand.IS_BEFORE) &&
    instantFilterValueSchema.safeParse(value).success;

  if (!isRecordFilterOperandExpectingValue(operand) || isInstantBoundary) {
    return { operand, value };
  }

  if (operand === ViewFilterOperand.IS_RELATIVE) {
    return { operand, value: '' };
  }

  const dateRange = getDateRangeFilterValueFromDateFilterValue({
    value,
    timeZone,
  });

  return {
    operand,
    value:
      operand === ViewFilterOperand.IS_BETWEEN
        ? stringifyDateRangeFilterValue(dateRange)
        : dateRange.start,
  };
};
