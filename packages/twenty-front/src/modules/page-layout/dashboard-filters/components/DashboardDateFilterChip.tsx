import { useGetDashboardDateFilterChipLabelValue } from '@/page-layout/dashboard-filters/hooks/useGetDashboardDateFilterChipLabelValue';
import { SortOrFilterChip } from '@/views/components/SortOrFilterChip';
import { isDefined } from 'twenty-shared/utils';
import { IconCalendarEvent } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardDateFilterChipProps = {
  dateFilter: Pick<PageLayoutFilter, 'label' | 'icon' | 'defaultValue'>;
};

export const DashboardDateFilterChip = ({
  dateFilter,
}: DashboardDateFilterChipProps) => {
  const { getIcon } = useIcons();
  const { getDashboardDateFilterChipLabelValue } =
    useGetDashboardDateFilterChipLabelValue();

  return (
    <SortOrFilterChip
      type="filter"
      labelKey={dateFilter.label}
      labelValue={
        isDefined(dateFilter.defaultValue)
          ? getDashboardDateFilterChipLabelValue(dateFilter.defaultValue)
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
