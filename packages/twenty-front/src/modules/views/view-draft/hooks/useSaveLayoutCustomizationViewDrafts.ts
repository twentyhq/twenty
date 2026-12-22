import { useStore } from 'jotai';
import { useCallback } from 'react';
import { findById, isDefined } from 'twenty-shared/utils';

import { useOptimisticRemoveNavigationMenuItemsByViewId } from '@/navigation-menu-item/edit/hooks/useOptimisticRemoveNavigationMenuItemsByViewId';
import { usePerformViewApiPersist } from '@/views/hooks/internal/usePerformViewApiPersist';
import { usePerformViewApiUpdate } from '@/views/hooks/internal/usePerformViewApiUpdate';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { useSaveViewDraft } from '@/views/view-draft/hooks/useSaveViewDraft';
import { viewDraftsState } from '@/views/view-draft/states/viewDraftsState';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';

export const useSaveLayoutCustomizationViewDrafts = () => {
  const store = useStore();
  const { saveViewDraft } = useSaveViewDraft();
  const { performViewApiUpdate } = usePerformViewApiUpdate();
  const { performViewApiDestroy } = usePerformViewApiPersist();
  const { removeNavigationMenuItemsByViewIds } =
    useOptimisticRemoveNavigationMenuItemsByViewId();

  const saveLayoutCustomizationViewDrafts =
    useCallback(async (): Promise<boolean> => {
      const getPersistedView = (viewId: string) =>
        store.get(persistedViewsSelector.atom).find(findById(viewId));

      for (const viewId of Object.keys(store.get(viewDraftsState.atom))) {
        if (!isDefined(getPersistedView(viewId))) {
          continue;
        }

        if (!(await saveViewDraft(viewId))) {
          return false;
        }
      }

      const { positionByViewId, deletedViewIds } = store.get(
        viewListDraftState.atom,
      );

      // Cancel after a failed step below must keep these views: they are saved
      store.set(viewListDraftState.atom, (viewListDraft) => ({
        ...viewListDraft,
        createdViewIds: viewListDraft.createdViewIds.filter((viewId) =>
          viewListDraft.deletedViewIds.includes(viewId),
        ),
      }));

      for (const [viewId, position] of Object.entries(positionByViewId)) {
        const persistedView = getPersistedView(viewId);

        if (
          !isDefined(persistedView) ||
          persistedView.position === position ||
          deletedViewIds.includes(viewId)
        ) {
          continue;
        }

        const { status } = await performViewApiUpdate({
          id: viewId,
          input: { position },
        });

        if (status === 'failed') {
          return false;
        }
      }

      store.set(viewListDraftState.atom, (viewListDraft) => ({
        ...viewListDraft,
        positionByViewId: Object.fromEntries(
          Object.entries(viewListDraft.positionByViewId).filter(
            ([viewId, position]) => positionByViewId[viewId] !== position,
          ),
        ),
      }));

      for (const viewId of deletedViewIds) {
        if (isDefined(getPersistedView(viewId))) {
          const { status } = await performViewApiDestroy({ id: viewId });

          if (status === 'failed') {
            return false;
          }
        }

        removeNavigationMenuItemsByViewIds([viewId]);
        store.set(viewListDraftState.atom, (viewListDraft) => ({
          ...viewListDraft,
          deletedViewIds: viewListDraft.deletedViewIds.filter(
            (deletedViewId) => deletedViewId !== viewId,
          ),
          createdViewIds: viewListDraft.createdViewIds.filter(
            (createdViewId) => createdViewId !== viewId,
          ),
        }));
      }

      return true;
    }, [
      performViewApiDestroy,
      performViewApiUpdate,
      removeNavigationMenuItemsByViewIds,
      saveViewDraft,
      store,
    ]);

  return { saveLayoutCustomizationViewDrafts };
};
