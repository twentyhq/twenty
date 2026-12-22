import { useStore } from 'jotai';
import { useCallback } from 'react';

import { useUpdateViewDraft } from '@/views/view-draft/hooks/useUpdateViewDraft';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';

export const useDeleteViewInDraft = () => {
  const store = useStore();
  const { removeViewDrafts } = useUpdateViewDraft();

  const deleteViewInDraft = useCallback(
    (viewId: string) => {
      removeViewDrafts([viewId]);
      store.set(viewListDraftState.atom, (viewListDraft) => ({
        ...viewListDraft,
        deletedViewIds: [...viewListDraft.deletedViewIds, viewId],
      }));
    },
    [removeViewDrafts, store],
  );

  return { deleteViewInDraft };
};
