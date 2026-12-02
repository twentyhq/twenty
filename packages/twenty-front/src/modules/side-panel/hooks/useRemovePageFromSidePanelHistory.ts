import { isDefined } from 'twenty-shared/utils';
import { useStore } from 'jotai';
import { useCallback } from 'react';

import { useCloseSidePanelMenu } from '@/side-panel/hooks/useCloseSidePanelMenu';
import { releaseRemovedRoutedFlowStateScopes } from '@/side-panel/routing/utils/releaseRemovedRoutedFlowStateScopes';
import { hasUserSelectedSidePanelListItemState } from '@/side-panel/states/hasUserSelectedSidePanelListItemState';
import { sidePanelNavigationMorphItemsByPageState } from '@/side-panel/states/sidePanelNavigationMorphItemsByPageState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { sidePanelSubPageStackComponentState } from '@/side-panel/states/sidePanelSubPageStackComponentState';
import { getSidePanelPageRemoval } from '@/side-panel/utils/getSidePanelPageRemoval';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';

export const useRemovePageFromSidePanelHistory = () => {
  const store = useStore();
  const { closeSidePanelMenu } = useCloseSidePanelMenu();

  const removePageFromSidePanelHistory = useCallback(
    (pageId: string) => {
      const removal = getSidePanelPageRemoval({
        pageId,
        stack: store.get(sidePanelNavigationStackState.atom),
        morphItemsByPage: store.get(
          sidePanelNavigationMorphItemsByPageState.atom,
        ),
      });

      if (removal.type === 'close') {
        closeSidePanelMenu();
        return;
      }

      if (removal.type === 'skip') {
        return;
      }

      store.set(
        sidePanelNavigationMorphItemsByPageState.atom,
        removal.remainingMorphItemsByPage,
      );
      if (removal.shouldClearPageState) {
        store.set(
          sidePanelSubPageStackComponentState.atomFamily({
            instanceId: pageId,
          }),
          [],
        );
      }

      if (isDefined(removal.tabListId)) {
        store.set(
          activeTabIdComponentState.atomFamily({
            instanceId: removal.tabListId,
          }),
          null,
        );
      }

      store.set(sidePanelNavigationStackState.atom, removal.remainingItems);
      releaseRemovedRoutedFlowStateScopes(removal);

      if (removal.isCurrentPage) {
        store.set(hasUserSelectedSidePanelListItemState.atom, false);
      }
    },
    [store, closeSidePanelMenu],
  );

  return { removePageFromSidePanelHistory };
};
