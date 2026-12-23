import { getDashboardDateFilterValueForOperand } from '@/page-layout/dashboard-filters/utils/getDashboardDateFilterValueForOperand';
import { type DashboardFilterChipPlacement } from '@/page-layout/dashboard-filters/types/DashboardFilterChipPlacement';
import { getDashboardFilterValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterValue';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { DATE_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/object-record/object-filter-dropdown/constants/DatePickerDropdownContentWidth';
import { DashboardDateFilterValuePicker } from '@/page-layout/dashboard-filters/components/DashboardDateFilterValuePicker';
import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { convertDashboardDateFilterToRecordFilter } from '@/page-layout/dashboard-filters/utils/convertDashboardDateFilterToRecordFilter';
import { useGetRecordFilterValueLabel } from '@/object-record/record-filter/hooks/useGetRecordFilterValueLabel';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardDateFilterChipProps = {
  placement: DashboardFilterChipPlacement;
  dateFilter: Pick<
    PageLayoutFilter,
    'id' | 'type' | 'label' | 'icon' | 'bindings' | 'defaultValue'
  >;
};

export const DashboardDateFilterChip = ({
  placement,
  dateFilter,
}: DashboardDateFilterChipProps) => {
  const { getRecordFilterValueLabel } = useGetRecordFilterValueLabel();

  const recordFilter = convertDashboardDateFilterToRecordFilter(dateFilter);

  const { userTimezone } = useUserTimezone();
  const filterValue = getDashboardFilterValue(dateFilter);
  const valueLabel = isDefined(recordFilter)
    ? getRecordFilterValueLabel(recordFilter)
    : undefined;

  return (
    <DashboardFilterChipDropdown
      placement={placement}
      filter={dateFilter}
      filterValue={filterValue}
      valueLabel={valueLabel}
      getValueForOperand={(operand) =>
        getDashboardDateFilterValueForOperand({
          operand,
          value: filterValue.value,
          timeZone: userTimezone,
        }).value
      }
      dropdownType="panel"
      contentWidth={DATE_PICKER_DROPDOWN_CONTENT_WIDTH}
    >
      <DashboardDateFilterValuePicker
        dateFilter={dateFilter}
        filterValue={filterValue}
      />
    </DashboardFilterChipDropdown>
  );
};
