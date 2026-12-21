import { useStore } from 'jotai';
import { useCallback } from 'react';

import { type DraggableListDropResult } from '@/ui/layout/draggable-list/types/DraggableListDropResult';
import { type View } from '@/views/types/View';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';
import { isDefined } from 'twenty-shared/utils';
import { moveArrayItem } from '~/utils/array/moveArrayItem';

export const useReorderViews = () => {
  const store = useStore();

  const reorderViews = useCallback(
    (
      views: Pick<View, 'id'>[],
      { source, destination }: DraggableListDropResult,
    ) => {
      if (!isDefined(destination)) {
        return;
      }

      const reorderedViews = moveArrayItem(views, {
        fromIndex: source.index,
        toIndex: destination.index,
      });

      store.set(viewListDraftState.atom, (viewListDraft) => ({
        ...viewListDraft,
        positionByViewId: {
          ...viewListDraft.positionByViewId,
          ...Object.fromEntries(
            reorderedViews.map(({ id }, index) => [id, index]),
          ),
        },
      }));
    },
    [store],
  );

  return { reorderViews };
};
