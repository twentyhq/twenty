import { useStore } from 'jotai';
import { useCallback } from 'react';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';

export const useCopySplitViewRecordParentView = () => {
  const store = useStore();

  return useCallback(
    (fromPane: SplitViewPane) => {
      const firstPaneParentView =
        contextStoreRecordShowParentViewComponentState.atomFamily({
          instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
        });
      const secondPaneParentView =
        contextStoreRecordShowParentViewComponentState.atomFamily({
          instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
        });

      if (fromPane === 'first') {
        store.set(secondPaneParentView, store.get(firstPaneParentView));
        return;
      }

      store.set(firstPaneParentView, store.get(secondPaneParentView));
    },
    [store],
  );
};
