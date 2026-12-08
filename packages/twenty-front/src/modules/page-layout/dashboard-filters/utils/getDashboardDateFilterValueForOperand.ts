import { getDateRangeFilterValueFromDateFilterValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterValueFromDateFilterValue';
import { type DashboardDateFilterValue } from '@/page-layout/dashboard-filters/types/DashboardDateFilterValue';
import { isNonEmptyString } from '@sniptt/guards';
import {
  dateRangeFilterValueSchema,
  instantFilterValueSchema,
  isDefined,
  isRecordFilterOperandExpectingValue,
  plainDateFilterValueSchema,
  stringifyDateRangeFilterValue,
} from 'twenty-shared/utils';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

export const getDashboardDateFilterValueForOperand = ({
  operand,
  value,
  timeZone,
}: {
  operand: ViewFilterOperand;
  value: DashboardDateFilterValue | null;
  timeZone: string;
}): DashboardDateFilterValue | undefined => {
  if (!isRecordFilterOperandExpectingValue(operand)) {
    return { operand, value: '' };
  }

  if (!isNonEmptyString(value?.value)) {
    return undefined;
  }

  if (operand === ViewFilterOperand.IS_BETWEEN) {
    return {
      operand,
      value: stringifyDateRangeFilterValue(
        getDateRangeFilterValueFromDateFilterValue({
          value: value.value,
          timeZone,
        }),
      ),
    };
  }

  const instant = instantFilterValueSchema.safeParse(value.value).data;
  const plainDate =
    instant?.toZonedDateTimeISO(timeZone).toPlainDate() ??
    plainDateFilterValueSchema.safeParse(value.value).data ??
    dateRangeFilterValueSchema.safeParse(value.value).data?.start;

  if (!isDefined(plainDate)) {
    return undefined;
  }

  const shouldKeepTime =
    operand === ViewFilterOperand.IS_AFTER ||
    operand === ViewFilterOperand.IS_BEFORE;

  return {
    operand,
    value:
      shouldKeepTime && isDefined(instant)
        ? instant.toString()
        : plainDate.toString(),
  };
};
