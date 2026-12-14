import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_MENU_TAB_ICON_DEFAULT } from '@/navigation-menu-item/common/constants/NavigationMenuTabIconDefault';
import { currentNavigationMenuTabIdState } from '@/navigation-menu-item/common/states/currentNavigationMenuTabIdState';
import { navigationMenuItemIdToRenameState } from '@/navigation-menu-item/common/states/navigationMenuItemIdToRenameState';
import { navigationMenuTabIdToPickIconState } from '@/navigation-menu-item/common/states/navigationMenuTabIdToPickIconState';
import { navigationMenuItemsDraftState } from '@/navigation-menu-item/common/states/navigationMenuItemsDraftState';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { getAvailableLabel } from '~/utils/getAvailableLabel';

export const useCreateNavigationMenuTab = () => {
  const { t } = useLingui();
  const { createItem } = useNavigationMenuItemEditController('workspace');
  const store = useStore();
  const setCurrentNavigationMenuTabId = useSetAtomState(
    currentNavigationMenuTabIdState,
  );
  const setNavigationMenuItemIdToRename = useSetAtomState(
    navigationMenuItemIdToRenameState,
  );
  const setNavigationMenuTabIdToPickIcon = useSetAtomState(
    navigationMenuTabIdToPickIconState,
  );

  const createNavigationMenuTab = () => {
    const tabId = createItem({
      type: NavigationMenuItemType.TAB,
      name: getAvailableLabel({
        label: t`New tab`,
        takenLabels: (store.get(navigationMenuItemsDraftState.atom) ?? [])
          .filter(
            (item) =>
              item.type === NavigationMenuItemType.TAB &&
              !isDefined(item.parentId),
          )
          .map((tab) => tab.name)
          .filter(isNonEmptyString),
      }),
      icon: NAVIGATION_MENU_TAB_ICON_DEFAULT,
    });
    setCurrentNavigationMenuTabId(tabId);
    setNavigationMenuItemIdToRename(tabId);
    setNavigationMenuTabIdToPickIcon(tabId);
  };

  return { createNavigationMenuTab };
};
