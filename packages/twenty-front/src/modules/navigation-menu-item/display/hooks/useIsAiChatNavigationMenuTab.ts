import { navigationMenuItemsWithHiddenSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsWithHiddenSelector';
import { filterWorkspaceNavigationMenuItems } from '@/navigation-menu-item/common/utils/filterWorkspaceNavigationMenuItems';
import { isAiChatNavigationMenuTab } from '@/navigation-menu-item/common/utils/isAiChatNavigationMenuTab';
import { useNavigationMenuBuiltInSectionAvailability } from '@/navigation-menu-item/display/hooks/useNavigationMenuBuiltInSectionAvailability';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useIsAiChatNavigationMenuTab = () => {
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();
  const navigationMenuItemsWithHidden = useAtomStateValue(
    navigationMenuItemsWithHiddenSelector,
  );
  const { isBuiltInSectionAvailable } =
    useNavigationMenuBuiltInSectionAvailability();

  return (tabId: string) => {
    const isTabShown = workspaceNavigationMenuItems.some(
      ({ id }) => id === tabId,
    );

    return isAiChatNavigationMenuTab({
      tabId,
      navigationMenuItems: isTabShown
        ? workspaceNavigationMenuItems
        : filterWorkspaceNavigationMenuItems(navigationMenuItemsWithHidden),
      isBuiltInSectionAvailable,
    });
  };
};
