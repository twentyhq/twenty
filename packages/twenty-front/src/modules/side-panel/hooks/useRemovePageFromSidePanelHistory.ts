import { isNonEmptyArray } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useCallback } from 'react';

import { useCloseSidePanelMenu } from '@/side-panel/hooks/useCloseSidePanelMenu';
import { releaseRemovedRoutedFlowStateScopes } from '@/side-panel/routing/utils/releaseRemovedRoutedFlowStateScopes';
import { hasUserSelectedSidePanelListItemState } from '@/side-panel/states/hasUserSelectedSidePanelListItemState';
import { sidePanelNavigationMorphItemsByPageState } from '@/side-panel/states/sidePanelNavigationMorphItemsByPageState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { sidePanelSubPageStackComponentState } from '@/side-panel/states/sidePanelSubPageStackComponentState';
import { getShowPageTabListComponentId } from '@/ui/layout/show-page/utils/getShowPageTabListComponentId';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';

export const useRemovePageFromSidePanelHistory = () => {
  const store = useStore();
  const { closeSidePanelMenu } = useCloseSidePanelMenu();

  const removePageFromSidePanelHistory = useCallback(
    (pageId: string) => {
      const stack = store.get(sidePanelNavigationStackState.atom);
      const isCurrentPage = stack.at(-1)?.pageId === pageId;

      if (isCurrentPage && stack.length === 1) {
        closeSidePanelMenu();

        return;
      }

      const removedItems = isCurrentPage
        ? stack.slice(-1)
        : stack.filter((page) => page.pageId === pageId);

      if (!isNonEmptyArray(removedItems)) {
        return;
      }

      const remainingItems = isCurrentPage
        ? stack.slice(0, -1)
        : stack.filter((page) => page.pageId !== pageId);

      const morphItemsByPage = new Map(
        store.get(sidePanelNavigationMorphItemsByPageState.atom),
      );
      const morphItems = morphItemsByPage.get(pageId);
      morphItemsByPage.delete(pageId);
      store.set(
        sidePanelNavigationMorphItemsByPageState.atom,
        morphItemsByPage,
      );
      store.set(
        sidePanelSubPageStackComponentState.atomFamily({ instanceId: pageId }),
        [],
      );

      if (isNonEmptyArray(morphItems)) {
        store.set(
          activeTabIdComponentState.atomFamily({
            instanceId: getShowPageTabListComponentId({
              pageId,
              targetObjectId: morphItems[0].recordId,
            }),
          }),
          null,
        );
      }

      store.set(sidePanelNavigationStackState.atom, remainingItems);
      releaseRemovedRoutedFlowStateScopes({ removedItems, remainingItems });

      if (isCurrentPage) {
        store.set(hasUserSelectedSidePanelListItemState.atom, false);
      }
    },
    [store, closeSidePanelMenu],
  );

  return { removePageFromSidePanelHistory };
};
