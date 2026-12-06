import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { navigationMenuItemVisibilityRequestComponentState } from '@/side-panel/pages/navigation-menu-item-visibility/states/navigationMenuItemVisibilityRequestComponentState';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelPageInfoSelector } from '@/side-panel/states/sidePanelPageInfoSelector';
import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { IconEyeX } from 'twenty-ui/icon';
import { v4 } from 'uuid';

export const useNavigationMenuItemVisibilitySidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu, closeSidePanelMenu } = useSidePanelMenu();

  const openNavigationMenuItemVisibilityInSidePanel = useCallback(
    (navigationMenuItemId: string) => {
      const pageId = v4();

      store.set(
        navigationMenuItemVisibilityRequestComponentState.atomFamily({
          instanceId: pageId,
        }),
        { navigationMenuItemId },
      );

      navigateSidePanelMenu({
        page: SidePanelPages.NavigationMenuItemVisibility,
        pageTitle: t`Custom rule`,
        pageIcon: IconEyeX,
        pageId,
        resetNavigationStack: true,
      });
    },
    [navigateSidePanelMenu, store, t],
  );

  const closeNavigationMenuItemVisibilityInSidePanel = useCallback(
    (navigationMenuItemId: string) => {
      const sidePanelPageInfo = store.get(sidePanelPageInfoSelector.atom);

      if (
        !store.get(isSidePanelOpenedState.atom) ||
        sidePanelPageInfo.page !== SidePanelPages.NavigationMenuItemVisibility
      ) {
        return;
      }

      const navigationMenuItemVisibilityRequest = store.get(
        navigationMenuItemVisibilityRequestComponentState.atomFamily({
          instanceId: sidePanelPageInfo.instanceId,
        }),
      );

      if (
        navigationMenuItemVisibilityRequest?.navigationMenuItemId ===
        navigationMenuItemId
      ) {
        closeSidePanelMenu();
      }
    },
    [closeSidePanelMenu, store],
  );

  return {
    openNavigationMenuItemVisibilityInSidePanel,
    closeNavigationMenuItemVisibilityInSidePanel,
  };
};
