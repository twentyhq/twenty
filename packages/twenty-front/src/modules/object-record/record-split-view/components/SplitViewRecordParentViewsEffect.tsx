import { useStore } from 'jotai';
import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { getSplitViewPaneContextStoreInstanceId } from '@/object-record/record-split-view/utils/getSplitViewPaneContextStoreInstanceId';

export const SplitViewRecordParentViewsEffect = ({
  isInSplitView,
}: {
  isInSplitView: boolean;
}) => {
  const { pathname, state } = useLocation();
  const store = useStore();

  useLayoutEffect(() => {
    const { parentViews, standaloneRecordPathname } =
      getSplitViewHistoryState(state);
    if (!isInSplitView && standaloneRecordPathname !== pathname) {
      return;
    }

    for (const pane of ['first', 'second'] as const) {
      store.set(
        contextStoreRecordShowParentViewComponentState.atomFamily({
          instanceId: getSplitViewPaneContextStoreInstanceId(pane),
        }),
        parentViews?.[pane],
      );
    }
  }, [store, isInSplitView, pathname, state]);

  return null;
};
