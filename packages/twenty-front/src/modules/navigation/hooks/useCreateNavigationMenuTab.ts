import { useLingui } from '@lingui/react/macro';
import { NavigationMenuItemType } from 'twenty-shared/types';

import { NAVIGATION_MENU_TAB_ICON_DEFAULT } from '@/navigation-menu-item/common/constants/NavigationMenuTabIconDefault';
import { currentNavigationMenuTabIdState } from '@/navigation-menu-item/common/states/currentNavigationMenuTabIdState';
import { navigationMenuItemIdToRenameState } from '@/navigation-menu-item/common/states/navigationMenuItemIdToRenameState';
import { useWorkspaceNavigationMenuContainers } from '@/navigation-menu-item/display/hooks/useWorkspaceNavigationMenuContainers';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { getAvailableLabel } from '~/utils/getAvailableLabel';

export const useCreateNavigationMenuTab = () => {
  const { t } = useLingui();
  const { createItem } = useNavigationMenuItemEditController('workspace');
  const navigationMenuTabs = useWorkspaceNavigationMenuContainers({
    type: NavigationMenuItemType.TAB,
    containerId: null,
  });
  const setCurrentNavigationMenuTabId = useSetAtomState(
    currentNavigationMenuTabIdState,
  );
  const setNavigationMenuItemIdToRename = useSetAtomState(
    navigationMenuItemIdToRenameState,
  );

  const createNavigationMenuTab = () => {
    const tabId = createItem({
      type: NavigationMenuItemType.TAB,
      name: getAvailableLabel({
        label: t`New tab`,
        takenLabels: navigationMenuTabs.map((tab) => tab.name),
      }),
      icon: NAVIGATION_MENU_TAB_ICON_DEFAULT,
    });
    setCurrentNavigationMenuTabId(tabId);
    setNavigationMenuItemIdToRename(tabId);
  };

  return { createNavigationMenuTab };
};
