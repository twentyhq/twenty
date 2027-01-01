import { isNonEmptyString } from '@sniptt/guards';

import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { useFocusedPaneLocation } from '@/pane-page/hooks/useFocusedPaneLocation';
import { NavigationMenuItemIcon } from '@/navigation-menu-item/display/components/NavigationMenuItemIcon';
import { getPageLayoutNavigationMenuItemComputedLink } from '@/navigation-menu-item/display/page-layout/utils/getPageLayoutNavigationMenuItemComputedLink';
import type { NavigationMenuItemSectionContentProps } from '@/navigation-menu-item/display/sections/types/NavigationMenuItemSectionContentProps';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { NavigationMenuTabFirstItemOpenEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuTabFirstItemOpenEffect';

type NavigationMenuItemPageLayoutDisplayProps =
  NavigationMenuItemSectionContentProps;

export const NavigationMenuItemPageLayoutDisplay = ({
  item,
  editModeProps,
  isDragging,
  rightOptions,
}: NavigationMenuItemPageLayoutDisplayProps) => {
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );

  const focusedPaneLocation = useFocusedPaneLocation();

  const label = item.name ?? '';
  const computedLink = getPageLayoutNavigationMenuItemComputedLink(item);

  const isActive =
    computedLink !== '' && focusedPaneLocation.pathname === computedLink;

  return (
    <>
      {isNonEmptyString(computedLink) && (
        <NavigationMenuTabFirstItemOpenEffect to={computedLink} />
      )}
      <NavigationDrawerItem
        label={label}
        to={
          isNavigationCustomizationEnabled || isDragging
            ? undefined
            : computedLink
        }
        onClick={
          isNavigationCustomizationEnabled
            ? editModeProps?.onEditModeClick
            : undefined
        }
        Icon={() => <NavigationMenuItemIcon navigationMenuItem={item} />}
        active={isActive}
        isSelectedInEditMode={editModeProps?.isSelectedInEditMode}
        isDragging={isDragging}
        triggerEvent="CLICK"
        rightOptions={rightOptions}
      />
    </>
  );
};
