import { useStore } from 'jotai';
import { useCallback } from 'react';

import { pendingViewSaveFamilyState } from '@/views/states/pendingViewSaveFamilyState';

export const useEnqueueViewSave = () => {
  const store = useStore();

  // Saves diff against the view as the previous save left it, so saves of one view must not overlap
  const enqueueViewSave = useCallback(
    <TResult>({
      viewId,
      save,
    }: {
      viewId: string;
      save: () => Promise<TResult>;
    }): Promise<TResult> => {
      const pendingViewSaveAtom = pendingViewSaveFamilyState.atomFamily({
        viewId,
      });

      const queuedSave = (
        store.get(pendingViewSaveAtom) ?? Promise.resolve()
      ).then(save);

      const settledSave = queuedSave.then(
        () => undefined,
        () => undefined,
      );

      store.set(pendingViewSaveAtom, settledSave);

      settledSave.then(() => {
        if (store.get(pendingViewSaveAtom) === settledSave) {
          store.set(pendingViewSaveAtom, null);
        }
      });

      return queuedSave;
    },
    [store],
  );

  return { enqueueViewSave };
};
