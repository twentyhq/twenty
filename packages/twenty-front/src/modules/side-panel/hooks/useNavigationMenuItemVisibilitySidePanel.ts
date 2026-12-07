import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { navigationMenuItemVisibilityRequestComponentState } from '@/side-panel/pages/navigation-menu-item-visibility/states/navigationMenuItemVisibilityRequestComponentState';
import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { IconEye } from 'twenty-ui/icon';
import { v4 } from 'uuid';

export const useNavigationMenuItemVisibilitySidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();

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
        pageTitle: t`Visibility`,
        pageIcon: IconEye,
        pageId,
        resetNavigationStack: true,
      });
    },
    [navigateSidePanelMenu, store, t],
  );

  return { openNavigationMenuItemVisibilityInSidePanel };
};
