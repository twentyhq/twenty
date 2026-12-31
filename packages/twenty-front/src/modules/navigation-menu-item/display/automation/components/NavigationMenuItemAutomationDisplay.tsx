import { isNonEmptyString } from '@sniptt/guards';
import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { useAutomationNavigationMenuItemTarget } from '@/navigation-menu-item/display/automation/hooks/useAutomationNavigationMenuItemTarget';
import { getAutomationNavigationMenuItemComputedLink } from '@/navigation-menu-item/display/automation/utils/getAutomationNavigationMenuItemComputedLink';
import { NavigationMenuItemIcon } from '@/navigation-menu-item/display/components/NavigationMenuItemIcon';
import { useIdentifyActiveNavigationMenuItems } from '@/navigation-menu-item/display/hooks/useIdentifyActiveNavigationMenuItems';
import type { NavigationMenuItemSectionContentProps } from '@/navigation-menu-item/display/sections/types/NavigationMenuItemSectionContentProps';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { NavigationMenuTabFirstItemOpenEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuTabFirstItemOpenEffect';

type NavigationMenuItemAutomationDisplayProps =
  NavigationMenuItemSectionContentProps;

export const NavigationMenuItemAutomationDisplay = ({
  item,
  editModeProps,
  isDragging,
  rightOptions,
}: NavigationMenuItemAutomationDisplayProps) => {
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );

  const { activeNavigationMenuItemIds } =
    useIdentifyActiveNavigationMenuItems();

  const { label, isUnavailable } = useAutomationNavigationMenuItemTarget(item);
  const computedLink = getAutomationNavigationMenuItemComputedLink(item);

  if (isUnavailable) {
    return null;
  }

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
        active={activeNavigationMenuItemIds.includes(item.id)}
        isSelectedInEditMode={editModeProps?.isSelectedInEditMode}
        isDragging={isDragging}
        triggerEvent="CLICK"
        rightOptions={rightOptions}
      />
    </>
  );
};
