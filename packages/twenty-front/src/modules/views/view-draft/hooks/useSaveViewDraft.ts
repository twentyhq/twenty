import { useStore } from 'jotai';
import { useCallback } from 'react';
import { findById, isDefined } from 'twenty-shared/utils';

import { usePerformViewApiUpdate } from '@/views/hooks/internal/usePerformViewApiUpdate';
import { usePerformViewFieldApiPersist } from '@/views/hooks/internal/usePerformViewFieldApiPersist';
import { usePerformViewGroupApiPersist } from '@/views/hooks/internal/usePerformViewGroupApiPersist';
import { usePersistViewFiltersAndSorts } from '@/views/hooks/usePersistViewFiltersAndSorts';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { savingViewDraftIdsState } from '@/views/view-draft/states/savingViewDraftIdsState';
import { viewDraftsState } from '@/views/view-draft/states/viewDraftsState';
import { computeViewDraftChanges } from '@/views/view-draft/utils/computeViewDraftChanges';
import { removeSavedChangesFromViewDraft } from '@/views/view-draft/utils/removeSavedChangesFromViewDraft';

export const useSaveViewDraft = () => {
  const store = useStore();
  const { performViewApiUpdate } = usePerformViewApiUpdate();
  const { persistViewFiltersAndSorts } = usePersistViewFiltersAndSorts();
  const { performViewGroupApiCreate, performViewGroupApiUpdate } =
    usePerformViewGroupApiPersist();
  const {
    performViewFieldApiCreate,
    performViewFieldApiUpdate,
    performViewFieldApiDestroy,
  } = usePerformViewFieldApiPersist();

  const saveViewDraftChanges = useCallback(
    async (viewId: string): Promise<boolean> => {
      const savedViewDraft = store.get(viewDraftsState.atom)[viewId];

      if (!isDefined(savedViewDraft)) {
        return true;
      }

      const getPersistedView = () =>
        store.get(persistedViewsSelector.atom).find(findById(viewId));

      const getRemainingChanges = () => {
        const view = getPersistedView();

        return isDefined(view)
          ? computeViewDraftChanges({ view, viewDraft: savedViewDraft })
          : undefined;
      };

      const settingsToUpdate = getRemainingChanges()?.settingsToUpdate;

      if (
        isDefined(settingsToUpdate) &&
        Object.keys(settingsToUpdate).length > 0
      ) {
        const { status } = await performViewApiUpdate({
          id: viewId,
          input: settingsToUpdate,
        });

        if (status === 'failed') {
          return false;
        }
      }

      // Read again: a new group by makes the server recreate the groups
      const changes = getRemainingChanges();

      if (!isDefined(changes)) {
        return false;
      }

      const {
        viewGroupsToCreate,
        viewGroupsToUpdate,
        viewFieldsToCreate,
        viewFieldsToUpdate,
        viewFieldIdsToDelete,
      } = changes;

      const saveSteps = [
        () =>
          performViewGroupApiUpdate({
            inputs: viewGroupsToUpdate.map(({ id, ...update }) => ({
              id,
              update,
            })),
          }),
        () =>
          performViewGroupApiCreate({
            inputs: viewGroupsToCreate.map((viewGroup) => ({
              ...viewGroup,
              viewId,
            })),
          }),
        () => performViewFieldApiCreate({ inputs: viewFieldsToCreate }),
        () => performViewFieldApiUpdate(viewFieldsToUpdate),
        () =>
          performViewFieldApiDestroy(
            viewFieldIdsToDelete.map((id) => ({ input: { id } })),
          ),
      ];

      for (const saveStep of saveSteps) {
        const { status } = await saveStep();

        if (status === 'failed') {
          return false;
        }
      }

      if (isDefined(savedViewDraft.filtersAndSorts)) {
        const view = getPersistedView();

        if (
          !isDefined(view) ||
          !(await persistViewFiltersAndSorts({
            view,
            filtersAndSorts: savedViewDraft.filtersAndSorts,
          }))
        ) {
          return false;
        }
      }

      store.set(viewDraftsState.atom, (viewDrafts) => {
        const viewDraft = viewDrafts[viewId];

        return isDefined(viewDraft)
          ? {
              ...viewDrafts,
              [viewId]: removeSavedChangesFromViewDraft({
                viewDraft,
                savedViewDraft,
              }),
            }
          : viewDrafts;
      });

      return true;
    },
    [
      store,
      performViewApiUpdate,
      persistViewFiltersAndSorts,
      performViewGroupApiCreate,
      performViewGroupApiUpdate,
      performViewFieldApiCreate,
      performViewFieldApiUpdate,
      performViewFieldApiDestroy,
    ],
  );

  const saveViewDraft = useCallback(
    async (viewId: string): Promise<boolean> => {
      store.set(savingViewDraftIdsState.atom, (viewIds) => [
        ...viewIds,
        viewId,
      ]);

      try {
        return await saveViewDraftChanges(viewId);
      } finally {
        store.set(savingViewDraftIdsState.atom, (viewIds) =>
          viewIds.filter((savingViewId) => savingViewId !== viewId),
        );
      }
    },
    [saveViewDraftChanges, store],
  );

  return { saveViewDraft };
};
