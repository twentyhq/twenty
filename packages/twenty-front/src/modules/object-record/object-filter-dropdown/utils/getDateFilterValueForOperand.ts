import { isNonEmptyString } from '@sniptt/guards';
import { Temporal } from 'temporal-polyfill';
import { RecordFilterOperand } from 'twenty-shared/types';
import {
  dateRangeFilterValueSchema,
  relativeDateFilterStringifiedSchema,
  stringifyDateRangeFilterValue,
} from 'twenty-shared/utils';

import { convertDateTimeFilterValue } from '@/object-record/object-filter-dropdown/utils/convertDateTimeFilterValue';
import { getDateFilterValueFromRangeStart } from '@/object-record/object-filter-dropdown/utils/getDateFilterValueFromRangeStart';
import { getDateRangeFilterValueFromDateFilterValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterValueFromDateFilterValue';

export const getDateFilterValueForOperand = ({
  operand,
  previousOperand,
  value,
  filterType,
  timeZone,
}: {
  operand: RecordFilterOperand;
  previousOperand: RecordFilterOperand | undefined;
  value: string;
  filterType: 'DATE' | 'DATE_TIME';
  timeZone: string;
}): string => {
  if (operand === RecordFilterOperand.IS_BETWEEN) {
    return stringifyDateRangeFilterValue(
      getDateRangeFilterValueFromDateFilterValue({ value, timeZone }),
    );
  }

  const previousDateRange = dateRangeFilterValueSchema.safeParse(value);

  if (previousDateRange.success) {
    return getDateFilterValueFromRangeStart({
      startDay: previousDateRange.data.start.toString(),
      operand,
      filterType,
      timeZone,
    });
  }

  if (
    !isNonEmptyString(value) ||
    relativeDateFilterStringifiedSchema.safeParse(value).success
  ) {
    const now = Temporal.Now.zonedDateTimeISO(timeZone);

    return filterType === 'DATE' || operand === RecordFilterOperand.IS
      ? now.toPlainDate().toString()
      : now.toInstant().toString();
  }

  const isDateTimeOperandFormatChange =
    filterType === 'DATE_TIME' &&
    (previousOperand === RecordFilterOperand.IS ||
      operand === RecordFilterOperand.IS);

  return isDateTimeOperandFormatChange
    ? (convertDateTimeFilterValue({
        value,
        targetOperand: operand,
        timeZone,
      }) ?? '')
    : value;
};
