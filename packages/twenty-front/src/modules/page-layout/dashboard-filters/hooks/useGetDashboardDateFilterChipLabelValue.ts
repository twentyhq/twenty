import { useGetDateFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateFilterDisplayValue';
import { useGetDateRangeFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateRangeFilterDisplayValue';
import { useGetDateTimeFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateTimeFilterDisplayValue';
import { getOperandLabelShort } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import {
  instantFilterValueSchema,
  isRecordFilterOperandExpectingValue,
  plainDateFilterValueSchema,
} from 'twenty-shared/utils';
import {
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

export const useGetDashboardDateFilterChipLabelValue = () => {
  const { userTimezone } = useUserTimezone();
  const { getDateFilterDisplayValue } = useGetDateFilterDisplayValue();
  const { getDateTimeFilterDisplayValue } = useGetDateTimeFilterDisplayValue();
  const { getDateRangeFilterDisplayValue } =
    useGetDateRangeFilterDisplayValue();

  const getDashboardDateFilterDisplayValue = ({
    operand,
    value,
  }: PageLayoutFilterDefaultValue) => {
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

  const getDashboardDateFilterChipLabelValue = (
    defaultValue: PageLayoutFilterDefaultValue,
  ) =>
    `${getOperandLabelShort(defaultValue.operand)}${getDashboardDateFilterDisplayValue(defaultValue)}`;

  return { getDashboardDateFilterChipLabelValue };
};
