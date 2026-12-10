import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { getIsFirstTabPinned } from '@/page-layout/utils/getIsFirstTabPinned';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { getPageLayoutTabPlacement, isDefined } from 'twenty-shared/utils';

export const useMovePageLayoutTab = (pageLayoutIdFromProps?: string) => {
  const pageLayoutId = useAvailableComponentInstanceIdOrThrow(
    PageLayoutComponentInstanceContext,
    pageLayoutIdFromProps,
  );

  const pageLayoutDraftState = useAtomComponentStateCallbackState(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );

  const store = useStore();

  const swapWithNeighborTab = useCallback(
    ({ tabId, direction }: { tabId: string; direction: 'left' | 'right' }) => {
      store.set(pageLayoutDraftState, (prev) => {
        const placement = getPageLayoutTabPlacement({
          pageLayout: { ...prev, isFirstTabPinned: getIsFirstTabPinned(prev) },
          tabId,
        });
        const neighbor = placement?.[direction];

        if (!isDefined(placement) || !isDefined(neighbor)) {
          return prev;
        }

        return {
          ...prev,
          tabs: prev.tabs.map((tab) => {
            if (tab.id === tabId) {
              return { ...tab, position: neighbor.position };
            }
            if (tab.id === neighbor.id) {
              return { ...tab, position: placement.tab.position };
            }
            return tab;
          }),
        };
      });
    },
    [pageLayoutDraftState, store],
  );

  const moveLeft = useCallback(
    (tabId: string) => swapWithNeighborTab({ tabId, direction: 'left' }),
    [swapWithNeighborTab],
  );

  const moveRight = useCallback(
    (tabId: string) => swapWithNeighborTab({ tabId, direction: 'right' }),
    [swapWithNeighborTab],
  );

  return { moveLeft, moveRight };
};
