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
  value: string | undefined;
  timeZone: string;
}): PageLayoutFilterDefaultValue => {
  if (!isRecordFilterOperandExpectingValue(operand)) {
    return { operand, value: '' };
  }

  const instant = instantFilterValueSchema.safeParse(value);

  if (
    instant.success &&
    (operand === ViewFilterOperand.IS_AFTER ||
      operand === ViewFilterOperand.IS_BEFORE)
  ) {
    return { operand, value: instant.data.toString() };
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
