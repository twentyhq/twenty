import { DASHBOARD_FILTER_TYPE_ICONS } from '@/page-layout/dashboard-filters/constants/DashboardFilterTypeIcons';
import { useOpenDashboardFilterSettings } from '@/page-layout/dashboard-filters/hooks/useOpenDashboardFilterSettings';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { SIDE_PANEL_CLICK_OUTSIDE_ID } from '@/side-panel/constants/SidePanelClickOutsideId';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { SortOrFilterChip } from '@/views/components/SortOrFilterChip';
import { type ComponentProps, type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import {
  Dropdown,
  type DropdownDismissEvent,
} from 'twenty-ui/components/navigation';
import { useIcons } from 'twenty-ui/icon/provider';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardFilterChipDropdownProps = {
  filter: Pick<PageLayoutFilter, 'id' | 'type' | 'label' | 'icon'>;
  labelValue: string;
  dropdownType: 'picker' | 'panel';
  contentWidth: ComponentProps<typeof DropdownContent>['width'];
  children: ReactNode;
};

export const DashboardFilterChipDropdown = ({
  filter,
  labelValue,
  dropdownType,
  contentWidth,
  children,
}: DashboardFilterChipDropdownProps) => {
  const { getIcon } = useIcons();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const { openDashboardFilterSettings } = useOpenDashboardFilterSettings();

  const FilterIcon = isDefined(filter.icon)
    ? getIcon(filter.icon)
    : DASHBOARD_FILTER_TYPE_ICONS[filter.type];

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen && isPageLayoutInEditMode) {
      openDashboardFilterSettings({
        filterId: filter.id,
        label: filter.label,
        Icon: FilterIcon,
      });
    }
  };

  const handleInteractOutside = (event: DropdownDismissEvent) => {
    const isInSidePanel = isDefined(
      event.target?.closest(
        `[data-click-outside-id="${SIDE_PANEL_CLICK_OUTSIDE_ID}"]`,
      ),
    );

    if (isPageLayoutInEditMode && isInSidePanel) {
      event.preventDefault();
    }
  };

  return (
    <DropdownRoot
      dropdownId={`dashboard-filter-${filter.id}`}
      type={dropdownType}
      onOpenChange={handleOpenChange}
      onInteractOutside={handleInteractOutside}
    >
      <Dropdown.Trigger render={<div />} nativeButton={false}>
        <SortOrFilterChip
          type="filter"
          labelKey={filter.label}
          labelValue={labelValue}
          Icon={FilterIcon}
        />
      </Dropdown.Trigger>
      <DropdownContent
        align="start"
        sideOffset={8}
        width={contentWidth}
        aria-label={filter.label}
      >
        {children}
      </DropdownContent>
    </DropdownRoot>
  );
};
