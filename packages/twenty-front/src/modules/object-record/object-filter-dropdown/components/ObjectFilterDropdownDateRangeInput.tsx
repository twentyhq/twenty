import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { useGetDateRangeFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateRangeFilterDisplayValue';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { getDateRangeFilterValueFromDateFilterValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterValueFromDateFilterValue';
import { DateRangePicker } from '@/ui/input/components/internal/date/components/DateRangePicker';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import {
  type DateRangeFilterValue,
  stringifyDateRangeFilterValue,
} from 'twenty-shared/utils';

export const ObjectFilterDropdownDateRangeInput = () => {
  const { userTimezone } = useUserTimezone();

  const objectFilterDropdownCurrentRecordFilter = useAtomComponentStateValue(
    objectFilterDropdownCurrentRecordFilterComponentState,
  );

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  const { getDateRangeFilterDisplayValue } =
    useGetDateRangeFilterDisplayValue();

  const handleChange = (dateRange: DateRangeFilterValue) => {
    const newFilterValue = stringifyDateRangeFilterValue(dateRange);

    applyObjectFilterDropdownFilterValue(
      newFilterValue,
      getDateRangeFilterDisplayValue(newFilterValue),
    );
  };

  return (
    <DateRangePicker
      instanceId="object-filter-dropdown-date-range-input"
      dateRange={getDateRangeFilterValueFromDateFilterValue({
        value: objectFilterDropdownCurrentRecordFilter?.value,
        timeZone: userTimezone,
      })}
      onChange={handleChange}
    />
  );
};
