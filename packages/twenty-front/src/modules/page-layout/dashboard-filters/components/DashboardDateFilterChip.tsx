import { DashboardDateFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardDateFilterDropdownContent';
import { convertDashboardDateFilterToRecordFilter } from '@/page-layout/dashboard-filters/utils/convertDashboardDateFilterToRecordFilter';
import { Dropdown } from '@/ui/layout/dropdown/components/Dropdown';
import { SortOrFilterChip } from '@/views/components/SortOrFilterChip';
import { useGetRecordFilterChipLabelValue } from '@/views/hooks/useGetRecordFilterChipLabelValue';
import { isDefined } from 'twenty-shared/utils';
import { IconCalendarEvent } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardDateFilterChipProps = {
  dateFilter: Pick<
    PageLayoutFilter,
    'id' | 'label' | 'icon' | 'bindings' | 'defaultValue'
  >;
};

export const DashboardDateFilterChip = ({
  dateFilter,
}: DashboardDateFilterChipProps) => {
  const { getIcon } = useIcons();
  const { getRecordFilterChipLabelValue } = useGetRecordFilterChipLabelValue();

  const recordFilter = convertDashboardDateFilterToRecordFilter(dateFilter);

  return (
    <Dropdown
      dropdownId={`dashboard-date-filter-${dateFilter.id}`}
      dropdownPlacement="bottom-start"
      dropdownOffset={{ y: 8, x: 0 }}
      clickableComponent={
        <SortOrFilterChip
          type="filter"
          labelKey={dateFilter.label}
          labelValue={
            isDefined(recordFilter)
              ? getRecordFilterChipLabelValue({ recordFilter })
              : ''
          }
          Icon={
            isDefined(dateFilter.icon)
              ? getIcon(dateFilter.icon)
              : IconCalendarEvent
          }
        />
      }
      dropdownComponents={
        <DashboardDateFilterDropdownContent dateFilter={dateFilter} />
      }
    />
  );
};
