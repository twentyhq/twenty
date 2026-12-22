import { useStore } from 'jotai';
import { useCallback } from 'react';
import { findById, isDefined } from 'twenty-shared/utils';

import { usePerformViewApiPersist } from '@/views/hooks/internal/usePerformViewApiPersist';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';

export const useDestroyIncompleteView = () => {
  const store = useStore();
  const { performViewApiDestroy } = usePerformViewApiPersist();

  const destroyIncompleteView = useCallback(
    async (viewId: string) => {
      const isViewCreated = isDefined(
        store.get(persistedViewsSelector.atom).find(findById(viewId)),
      );

      if (isViewCreated) {
        await performViewApiDestroy({ id: viewId });
      }
    },
    [performViewApiDestroy, store],
  );

  return { destroyIncompleteView };
};
