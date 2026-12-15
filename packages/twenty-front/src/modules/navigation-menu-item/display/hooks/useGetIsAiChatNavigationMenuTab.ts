import { navigationMenuItemsWithHiddenSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsWithHiddenSelector';
import { filterWorkspaceNavigationMenuItems } from '@/navigation-menu-item/common/utils/filterWorkspaceNavigationMenuItems';
import { isAiChatNavigationMenuTab } from '@/navigation-menu-item/common/utils/isAiChatNavigationMenuTab';
import { useNavigationMenuBuiltInSectionAvailability } from '@/navigation-menu-item/display/hooks/useNavigationMenuBuiltInSectionAvailability';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useGetIsAiChatNavigationMenuTab = () => {
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();
  const navigationMenuItemsWithHidden = useAtomStateValue(
    navigationMenuItemsWithHiddenSelector,
  );
  const { isBuiltInSectionAvailable } =
    useNavigationMenuBuiltInSectionAvailability();

  const workspaceNavigationMenuItemsWithHidden =
    filterWorkspaceNavigationMenuItems(navigationMenuItemsWithHidden);

  return (tabId: string) =>
    isAiChatNavigationMenuTab({
      tabId,
      visibleNavigationMenuItems: workspaceNavigationMenuItems,
      navigationMenuItemsWithHidden: workspaceNavigationMenuItemsWithHidden,
      isBuiltInSectionAvailable,
    });
};
