import { DATE_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/object-record/object-filter-dropdown/constants/DatePickerDropdownContentWidth';
import { DashboardDateFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardDateFilterDropdownContent';
import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { convertDashboardDateFilterToRecordFilter } from '@/page-layout/dashboard-filters/utils/convertDashboardDateFilterToRecordFilter';
import { useGetRecordFilterChipLabelValue } from '@/views/hooks/useGetRecordFilterChipLabelValue';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardDateFilterChipProps = {
  dateFilter: Pick<
    PageLayoutFilter,
    'id' | 'type' | 'label' | 'icon' | 'bindings' | 'defaultValue'
  >;
};

export const DashboardDateFilterChip = ({
  dateFilter,
}: DashboardDateFilterChipProps) => {
  const { getRecordFilterChipLabelValue } = useGetRecordFilterChipLabelValue();

  const recordFilter = convertDashboardDateFilterToRecordFilter(dateFilter);

  return (
    <DashboardFilterChipDropdown
      filter={dateFilter}
      labelValue={
        isDefined(recordFilter)
          ? getRecordFilterChipLabelValue({ recordFilter })
          : ''
      }
      dropdownType="panel"
      contentWidth={DATE_PICKER_DROPDOWN_CONTENT_WIDTH}
    >
      <DashboardDateFilterDropdownContent dateFilter={dateFilter} />
    </DashboardFilterChipDropdown>
  );
};
