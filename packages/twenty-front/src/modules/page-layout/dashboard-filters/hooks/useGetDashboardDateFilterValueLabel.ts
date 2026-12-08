import { useGetDateFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateFilterDisplayValue';
import { useGetDateRangeFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateRangeFilterDisplayValue';
import { useGetDateTimeFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateTimeFilterDisplayValue';
import { getOperandLabelShort } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { type DashboardDateFilterValue } from '@/page-layout/dashboard-filters/types/DashboardDateFilterValue';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import {
  instantFilterValueSchema,
  isDefined,
  isRecordFilterOperandExpectingValue,
  plainDateFilterValueSchema,
} from 'twenty-shared/utils';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

export const useGetDashboardDateFilterValueLabel = () => {
  const { userTimezone } = useUserTimezone();
  const { getDateFilterDisplayValue } = useGetDateFilterDisplayValue();
  const { getDateTimeFilterDisplayValue } = useGetDateTimeFilterDisplayValue();
  const { getDateRangeFilterDisplayValue } =
    useGetDateRangeFilterDisplayValue();

  const getDashboardDateFilterDisplayValue = ({
    operand,
    value,
  }: DashboardDateFilterValue) => {
    if (!isRecordFilterOperandExpectingValue(operand)) {
      return '';
    }

    if (operand === ViewFilterOperand.IS_BETWEEN) {
      return getDateRangeFilterDisplayValue(value);
    }

    const instant = instantFilterValueSchema.safeParse(value);

    if (instant.success) {
      return getDateTimeFilterDisplayValue(
        instant.data.toZonedDateTimeISO(userTimezone),
      ).displayValue;
    }

    const plainDate = plainDateFilterValueSchema.safeParse(value);

    if (plainDate.success) {
      return getDateFilterDisplayValue(
        plainDate.data.toZonedDateTime(userTimezone),
      ).displayValue;
    }

    return value;
  };

  const getDashboardDateFilterValueLabel = (
    value: DashboardDateFilterValue | null,
  ) =>
    isDefined(value)
      ? `${getOperandLabelShort(value.operand)}${getDashboardDateFilterDisplayValue(value)}`
      : '';

  return { getDashboardDateFilterValueLabel };
};
