import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { type DraggableListDropResult } from '@/ui/layout/draggable-list/types/DraggableListDropResult';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { type View } from '@/views/types/View';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';
import { computeViewPositionsAfterReorder } from '@/views/view-settings/utils/computeViewPositionsAfterReorder';

export const useReorderViews = () => {
  const store = useStore();
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();

  const reorderViews = useCallback(
    (
      sectionViews: Pick<View, 'id' | 'position'>[],
      { source, destination }: DraggableListDropResult,
    ) => {
      if (!isDefined(destination)) {
        return;
      }

      const orderedViews = store.get(
        viewsFromObjectMetadataItemFamilySelector.selectorFamily({
          objectMetadataItemId: objectMetadataItem.id,
        }),
      );

      store.set(viewListDraftState.atom, (viewListDraft) => ({
        ...viewListDraft,
        positionByViewId: {
          ...viewListDraft.positionByViewId,
          ...computeViewPositionsAfterReorder({
            orderedViews,
            sectionViews,
            fromIndex: source.index,
            toIndex: destination.index,
          }),
        },
      }));
    },
    [objectMetadataItem.id, store],
  );

  return { reorderViews };
};
