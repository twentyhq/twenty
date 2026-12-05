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

type ObjectFilterDropdownDateRangeInputContentProps = {
  instanceId: string;
  filter?: { value: string } | null;
  onChange: (value: string, displayValue: string) => void;
};

export const ObjectFilterDropdownDateRangeInputContent = ({
  instanceId,
  filter,
  onChange,
}: ObjectFilterDropdownDateRangeInputContentProps) => {
  const { userTimezone } = useUserTimezone();

  const { getDateRangeFilterDisplayValue } =
    useGetDateRangeFilterDisplayValue();

  const handleChange = (dateRange: DateRangeFilterValue) => {
    const newFilterValue = stringifyDateRangeFilterValue(dateRange);

    onChange(newFilterValue, getDateRangeFilterDisplayValue(newFilterValue));
  };

  return (
    <DateRangePicker
      instanceId={instanceId}
      dateRange={getDateRangeFilterValueFromDateFilterValue({
        value: filter?.value,
        timeZone: userTimezone,
      })}
      onChange={handleChange}
    />
  );
};

export const ObjectFilterDropdownDateRangeInput = () => {
  const objectFilterDropdownCurrentRecordFilter = useAtomComponentStateValue(
    objectFilterDropdownCurrentRecordFilterComponentState,
  );

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  return (
    <ObjectFilterDropdownDateRangeInputContent
      instanceId="object-filter-dropdown-date-range-input"
      filter={objectFilterDropdownCurrentRecordFilter}
      onChange={applyObjectFilterDropdownFilterValue}
    />
  );
};
