import { DashboardDateFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardDateFilterDropdownContent';
import { useDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useDashboardDateFilter';
import { useGetDashboardDateFilterValueLabel } from '@/page-layout/dashboard-filters/hooks/useGetDashboardDateFilterValueLabel';
import { useOpenDashboardDateFilterSettings } from '@/page-layout/dashboard-filters/hooks/useOpenDashboardDateFilterSettings';
import { dashboardDateFilterPendingOperandComponentFamilyState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterPendingOperandComponentFamilyState';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { SIDE_PANEL_CLICK_OUTSIDE_ID } from '@/side-panel/constants/SidePanelClickOutsideId';
import { Dropdown } from '@/ui/layout/dropdown/components/Dropdown';
import { useSetAtomComponentFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentFamilyState';
import { SortOrFilterChip } from '@/views/components/SortOrFilterChip';
import { isDefined } from 'twenty-shared/utils';
import { IconCalendarEvent } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';

type DashboardDateFilterChipProps = {
  filterId: string;
};

export const DashboardDateFilterChip = ({
  filterId,
}: DashboardDateFilterChipProps) => {
  const { getIcon } = useIcons();
  const dateFilter = useDashboardDateFilter(filterId);
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const { getDashboardDateFilterValueLabel } =
    useGetDashboardDateFilterValueLabel();
  const { openDashboardDateFilterSettings } =
    useOpenDashboardDateFilterSettings();
  const setDashboardDateFilterPendingOperand = useSetAtomComponentFamilyState(
    dashboardDateFilterPendingOperandComponentFamilyState,
    filterId,
  );

  if (!isDefined(dateFilter)) {
    return null;
  }

  const dropdownId = `dashboard-date-filter-${filterId}`;

  const handleDropdownOpen = () => {
    openDashboardDateFilterSettings({ filterId, label: dateFilter.label });
  };

  return (
    <Dropdown
      dropdownId={dropdownId}
      onOpen={isPageLayoutInEditMode ? handleDropdownOpen : undefined}
      onClose={() => setDashboardDateFilterPendingOperand(undefined)}
      dropdownPlacement="bottom-start"
      dropdownOffset={{ y: 8 }}
      excludedClickOutsideIds={
        isPageLayoutInEditMode ? [SIDE_PANEL_CLICK_OUTSIDE_ID] : undefined
      }
      clickableComponent={
        <SortOrFilterChip
          type="filter"
          labelKey={dateFilter.label}
          labelValue={getDashboardDateFilterValueLabel(dateFilter.value)}
          Icon={
            isDefined(dateFilter.icon)
              ? getIcon(dateFilter.icon)
              : IconCalendarEvent
          }
        />
      }
      dropdownComponents={
        <DashboardDateFilterDropdownContent
          filterId={filterId}
          dropdownId={dropdownId}
        />
      }
    />
  );
};
