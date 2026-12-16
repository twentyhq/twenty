import { NavigationMenuItemType } from 'twenty-shared/types';

import { useNavigationMenuContainerItems } from '@/navigation-menu-item/display/hooks/useNavigationMenuContainerItems';
import { useWorkspaceNavigationMenuContainers } from '@/navigation-menu-item/display/hooks/useWorkspaceNavigationMenuContainers';

export const useIsNavigationMenuContainerEmpty = (
  containerId: string | null,
) => {
  const { topLevelItems } = useNavigationMenuContainerItems(containerId);
  const sections = useWorkspaceNavigationMenuContainers({
    type: NavigationMenuItemType.SECTION,
    containerId,
  });

  return topLevelItems.length === 0 && sections.length === 0;
};
