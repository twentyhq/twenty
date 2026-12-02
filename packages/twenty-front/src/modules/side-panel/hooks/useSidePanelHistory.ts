import { isNonEmptyArray } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { useCloseSidePanelMenu } from '@/side-panel/hooks/useCloseSidePanelMenu';
import { useRemovePageFromSidePanelHistory } from '@/side-panel/hooks/useRemovePageFromSidePanelHistory';
import { releaseRemovedRoutedFlowStateScopes } from '@/side-panel/routing/utils/releaseRemovedRoutedFlowStateScopes';
import { hasUserSelectedSidePanelListItemState } from '@/side-panel/states/hasUserSelectedSidePanelListItemState';
import { sidePanelNavigationMorphItemsByPageState } from '@/side-panel/states/sidePanelNavigationMorphItemsByPageState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { sidePanelSubPageStackComponentState } from '@/side-panel/states/sidePanelSubPageStackComponentState';
import { getShowPageTabListComponentId } from '@/ui/layout/show-page/utils/getShowPageTabListComponentId';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';

export const useSidePanelHistory = () => {
  const store = useStore();
  const { closeSidePanelMenu } = useCloseSidePanelMenu();

  const { removePageFromSidePanelHistory } =
    useRemovePageFromSidePanelHistory();

  const goBackFromSidePanel = useCallback(() => {
    const currentPage = store.get(sidePanelNavigationStackState.atom).at(-1);

    if (!isDefined(currentPage)) {
      closeSidePanelMenu();

      return;
    }

    removePageFromSidePanelHistory(currentPage.pageId);
  }, [store, closeSidePanelMenu, removePageFromSidePanelHistory]);

  const goBackOneSubPageOrMainPage = useCallback(() => {
    const currentNavigationItem = store
      .get(sidePanelNavigationStackState.atom)
      .at(-1);

    if (!isDefined(currentNavigationItem)) {
      goBackFromSidePanel();
      return;
    }

    const subPageStack = store.get(
      sidePanelSubPageStackComponentState.atomFamily({
        instanceId: currentNavigationItem.pageId,
      }),
    );

    if (isNonEmptyArray(subPageStack)) {
      store.set(
        sidePanelSubPageStackComponentState.atomFamily({
          instanceId: currentNavigationItem.pageId,
        }),
        subPageStack.slice(0, -1),
      );
      return;
    }

    goBackFromSidePanel();
  }, [goBackFromSidePanel, store]);

  const navigateSidePanelHistory = useCallback(
    (pageIndex: number) => {
      const currentNavigationStack = store.get(
        sidePanelNavigationStackState.atom,
      );

      const newNavigationStack = currentNavigationStack.slice(0, pageIndex + 1);
      const removedNavigationItems = currentNavigationStack.slice(
        pageIndex + 1,
      );

      store.set(sidePanelNavigationStackState.atom, newNavigationStack);
      releaseRemovedRoutedFlowStateScopes({
        removedItems: removedNavigationItems,
        remainingItems: newNavigationStack,
      });

      const newNavigationStackItem = newNavigationStack.at(-1);

      if (!isDefined(newNavigationStackItem)) {
        throw new Error(
          doNotTranslate(
            `No side panel navigation stack item found for index ${pageIndex}`,
          ),
        );
      }

      const currentMorphItems = store.get(
        sidePanelNavigationMorphItemsByPageState.atom,
      );

      for (const [pageId, morphItems] of currentMorphItems.entries()) {
        if (!newNavigationStack.some((item) => item.pageId === pageId)) {
          store.set(
            sidePanelSubPageStackComponentState.atomFamily({
              instanceId: pageId,
            }),
            [],
          );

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
      }

      const newMorphItems = new Map(
        Array.from(currentMorphItems.entries()).filter(([pageId]) =>
          newNavigationStack.some((item) => item.pageId === pageId),
        ),
      );

      store.set(sidePanelNavigationMorphItemsByPageState.atom, newMorphItems);

      store.set(hasUserSelectedSidePanelListItemState.atom, false);
    },
    [store],
  );

  return {
    goBackFromSidePanel,
    goBackOneSubPageOrMainPage,
    navigateSidePanelHistory,
    removePageFromSidePanelHistory,
  };
};
