import { type ComponentProps } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type DropdownDismissEvent } from 'twenty-ui/components/navigation';

import { FILTER_CHIP_MENU_COLLISION_AVOIDANCE } from '@/object-record/record-filter/constants/FilterChipMenuCollisionAvoidance';
import { type DashboardFilterChipPlacement } from '@/page-layout/dashboard-filters/types/DashboardFilterChipPlacement';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { SIDE_PANEL_CLICK_OUTSIDE_ID } from '@/side-panel/constants/SidePanelClickOutsideId';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';

type DashboardFilterMenuProps = Pick<
  ComponentProps<typeof DropdownRoot>,
  'dropdownId' | 'type'
> &
  Pick<
    ComponentProps<typeof DropdownContent>,
    'anchor' | 'width' | 'finalFocus' | 'aria-label' | 'children'
  > & {
    placement: DashboardFilterChipPlacement;
    isChipPress: (event: DropdownDismissEvent) => boolean;
  };

export const DashboardFilterMenu = ({
  dropdownId,
  type,
  anchor,
  width,
  finalFocus,
  'aria-label': ariaLabel,
  placement,
  isChipPress,
  children,
}: DashboardFilterMenuProps) => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();

  const handleInteractOutside = (event: DropdownDismissEvent) => {
    const isEditedFromSidePanel =
      placement === 'bar' &&
      isPageLayoutInEditMode &&
      isDefined(
        event.target?.closest(
          `[data-click-outside-id="${SIDE_PANEL_CLICK_OUTSIDE_ID}"]`,
        ),
      );

    if (isChipPress(event) || isEditedFromSidePanel) {
      event.preventDefault();
    }
  };

  return (
    <DropdownRoot
      dropdownId={dropdownId}
      type={type}
      onInteractOutside={handleInteractOutside}
    >
      <DropdownContent
        anchor={anchor}
        sideOffset={8}
        collisionAvoidance={FILTER_CHIP_MENU_COLLISION_AVOIDANCE}
        finalFocus={finalFocus}
        width={width}
        aria-label={ariaLabel}
      >
        {children}
      </DropdownContent>
    </DropdownRoot>
  );
};
