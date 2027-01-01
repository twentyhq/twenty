import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { getNavigationMenuContainersInDisplayOrder } from '@/navigation-menu-item/common/utils/getNavigationMenuContainersInDisplayOrder';
import { useNavigationMenuBuiltInSectionAvailability } from '@/navigation-menu-item/display/hooks/useNavigationMenuBuiltInSectionAvailability';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useWorkspaceNavigationMenuContainers = ({
  type,
  containerId,
}: {
  type: NavigationMenuItemType.TAB | NavigationMenuItemType.SECTION;
  containerId: string | null;
}) => {
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();
  const { isBuiltInSectionAvailable, hasBuiltInSectionFeatureFlags } =
    useNavigationMenuBuiltInSectionAvailability();
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );

  const containers = getNavigationMenuContainersInDisplayOrder({
    navigationMenuItems: workspaceNavigationMenuItems,
    type,
    containerId,
  });

  if (type === NavigationMenuItemType.SECTION) {
    return containers.filter(
      ({ builtInSectionKey }) =>
        !isDefined(builtInSectionKey) ||
        hasBuiltInSectionFeatureFlags(builtInSectionKey),
    );
  }

  if (isNavigationCustomizationEnabled) {
    return containers;
  }

  return containers.filter((tab) => {
    const tabChildren = workspaceNavigationMenuItems.filter(
      (item) => item.parentId === tab.id,
    );

    return (
      tabChildren.length === 0 ||
      tabChildren.some(
        (child) =>
          !isDefined(child.builtInSectionKey) ||
          isBuiltInSectionAvailable(child.builtInSectionKey),
      )
    );
  });
};
