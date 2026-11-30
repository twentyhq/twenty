import { getDateRangeFilterDisplayValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterDisplayValue';
import { useUserDateFormat } from '@/ui/input/components/internal/date/hooks/useUserDateFormat';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';

export const useGetDateRangeFilterDisplayValue = () => {
  const { userTimezone } = useUserTimezone();
  const { userDateFormat } = useUserDateFormat();

  return {
    getDateRangeFilterDisplayValue: (value: string | undefined) =>
      getDateRangeFilterDisplayValue({
        value,
        timeZone: userTimezone,
        dateFormat: userDateFormat,
      }),
  };
};
