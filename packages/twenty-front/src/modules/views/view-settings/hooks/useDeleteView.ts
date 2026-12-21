import { useStore } from 'jotai';
import { useCallback } from 'react';
import { findById, isDefined } from 'twenty-shared/utils';

import { useOptimisticRemoveNavigationMenuItemsByViewId } from '@/navigation-menu-item/edit/hooks/useOptimisticRemoveNavigationMenuItemsByViewId';
import { usePerformViewApiPersist } from '@/views/hooks/internal/usePerformViewApiPersist';
import { useGetViewCapabilities } from '@/views/hooks/useGetViewCapabilities';
import { useUpdateViewDraft } from '@/views/view-draft/hooks/useUpdateViewDraft';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';
import { useViewPickerVisibleViews } from '@/views/view-picker/hooks/useViewPickerVisibleViews';

export const useDeleteView = ({
  changeView,
}: {
  changeView: (viewId: string) => void;
}) => {
  const store = useStore();
  const { currentView, visibleViews } = useViewPickerVisibleViews();
  const { getViewCapabilities } = useGetViewCapabilities();
  const { removeViewDrafts } = useUpdateViewDraft();
  const { performViewApiDestroy } = usePerformViewApiPersist();
  const { removeNavigationMenuItemsByViewIds } =
    useOptimisticRemoveNavigationMenuItemsByViewId();

  const deleteView = useCallback(
    async (viewId: string) => {
      const view = visibleViews.find(findById(viewId));
      const viewToOpen = visibleViews.find(({ id }) => id !== viewId);

      if (
        !isDefined(view) ||
        !isDefined(viewToOpen) ||
        !getViewCapabilities(view).canDelete
      ) {
        return;
      }

      if (viewId === currentView?.id) {
        changeView(viewToOpen.id);
      }

      removeViewDrafts([viewId]);

      if (getViewCapabilities(view).editSurface === 'layoutCustomization') {
        store.set(viewListDraftState.atom, (viewListDraft) => ({
          ...viewListDraft,
          deletedViewIds: [...viewListDraft.deletedViewIds, viewId],
        }));

        return;
      }

      const { status } = await performViewApiDestroy({ id: viewId });

      if (status === 'successful') {
        removeNavigationMenuItemsByViewIds([viewId]);
      }
    },
    [
      changeView,
      currentView?.id,
      getViewCapabilities,
      performViewApiDestroy,
      removeNavigationMenuItemsByViewIds,
      removeViewDrafts,
      store,
      visibleViews,
    ],
  );

  return { deleteView };
};
