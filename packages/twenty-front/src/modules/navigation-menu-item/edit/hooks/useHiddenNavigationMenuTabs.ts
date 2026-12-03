import { navigationMenuItemsWithHiddenSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsWithHiddenSelector';
import { filterWorkspaceNavigationMenuItems } from '@/navigation-menu-item/common/utils/filterWorkspaceNavigationMenuItems';
import { getHiddenNavigationMenuTabs } from '@/navigation-menu-item/common/utils/getHiddenNavigationMenuTabs';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useHiddenNavigationMenuTabs = () => {
  const navigationMenuItemsWithHidden = useAtomStateValue(
    navigationMenuItemsWithHiddenSelector,
  );
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();

  return getHiddenNavigationMenuTabs({
    workspaceNavigationMenuItemsWithHidden: filterWorkspaceNavigationMenuItems(
      navigationMenuItemsWithHidden,
    ),
    visibleIds: new Set(workspaceNavigationMenuItems.map(({ id }) => id)),
  });
};
