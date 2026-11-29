import { useGetDateFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateFilterDisplayValue';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { dateRangeFilterValueSchema } from 'twenty-shared/utils';

export const useGetDateRangeFilterDisplayValue = () => {
  const { userTimezone } = useUserTimezone();
  const { getDateFilterDisplayValue } = useGetDateFilterDisplayValue();

  const getDateRangeFilterDisplayValue = (value: string | undefined) => {
    const dateRange = dateRangeFilterValueSchema.safeParse(value ?? '');

    if (!dateRange.success) {
      return '';
    }

    const { displayValue: startDisplayValue } = getDateFilterDisplayValue(
      dateRange.data.start.toZonedDateTime(userTimezone),
    );
    const { displayValue: endDisplayValue } = getDateFilterDisplayValue(
      dateRange.data.end.toZonedDateTime(userTimezone),
    );

    return `${startDisplayValue} – ${endDisplayValue}`;
  };

  return { getDateRangeFilterDisplayValue };
};
