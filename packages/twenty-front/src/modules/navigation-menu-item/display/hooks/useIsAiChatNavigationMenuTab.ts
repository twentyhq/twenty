import { isAiChatNavigationMenuTab } from '@/navigation-menu-item/common/utils/isAiChatNavigationMenuTab';
import { useNavigationMenuBuiltInSectionAvailability } from '@/navigation-menu-item/display/hooks/useNavigationMenuBuiltInSectionAvailability';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';

export const useIsAiChatNavigationMenuTab = () => {
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();
  const { isBuiltInSectionAvailable } =
    useNavigationMenuBuiltInSectionAvailability();

  return (tabId: string) =>
    isAiChatNavigationMenuTab({
      tabId,
      navigationMenuItems: workspaceNavigationMenuItems,
      isBuiltInSectionAvailable,
    });
};
