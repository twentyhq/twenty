import { useStore } from 'jotai';
import { useCallback } from 'react';

import { splitViewHiddenPaneFamilyState } from '@/object-record/record-split-view/states/splitViewHiddenPaneFamilyState';

export const useRevealSplitViewSecondPane = (
  firstPaneObjectMetadataId: string,
) => {
  const store = useStore();

  return useCallback(() => {
    const hiddenPane = splitViewHiddenPaneFamilyState.atomFamily(
      firstPaneObjectMetadataId,
    );

    if (store.get(hiddenPane) === 'second') {
      store.set(hiddenPane, null);
    }
  }, [store, firstPaneObjectMetadataId]);
};
