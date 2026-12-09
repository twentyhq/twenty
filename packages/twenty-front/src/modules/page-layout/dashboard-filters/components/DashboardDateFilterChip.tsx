import { convertDashboardDateFilterToRecordFilter } from '@/page-layout/dashboard-filters/utils/convertDashboardDateFilterToRecordFilter';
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
  );
};
