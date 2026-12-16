import { useNavigationMenuBuiltInSectionAvailability } from '@/navigation-menu-item/display/hooks/useNavigationMenuBuiltInSectionAvailability';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';

export const useHasNavigationMenuDirectMessagesSection = () => {
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();
  const { isBuiltInSectionAvailable } =
    useNavigationMenuBuiltInSectionAvailability();

  return (
    isBuiltInSectionAvailable('aiChatDirectMessages') &&
    workspaceNavigationMenuItems.some(
      ({ builtInSectionKey }) => builtInSectionKey === 'aiChatDirectMessages',
    )
  );
};
