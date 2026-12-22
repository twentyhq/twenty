import { useStore } from 'jotai';
import { useCallback } from 'react';

import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { usePerformViewFieldApiPersist } from '@/views/hooks/internal/usePerformViewFieldApiPersist';
import { useCanPersistViewChanges } from '@/views/hooks/useCanPersistViewChanges';
import { useGetViewFromState } from '@/views/hooks/useGetViewFromState';
import { type ViewField } from '@/views/types/ViewField';
import { useGetViewPersistTarget } from '@/views/view-draft/hooks/useGetViewPersistTarget';
import { useUpdateViewDraft } from '@/views/view-draft/hooks/useUpdateViewDraft';
import { computeViewFieldsToCreateAndUpdate } from '@/views/view-draft/utils/computeViewFieldsToCreateAndUpdate';
import { isDefined } from 'twenty-shared/utils';

export const useSaveCurrentViewFields = () => {
  const { canPersistChanges } = useCanPersistViewChanges();
  const { performViewFieldApiCreate, performViewFieldApiUpdate } =
    usePerformViewFieldApiPersist();

  const { getViewFromState } = useGetViewFromState();
  const { optimisticUpdateInDraft, applyChanges } =
    useUpdateMetadataStoreDraft();

  const currentViewIdCallbackState = useAtomComponentStateCallbackState(
    contextStoreCurrentViewIdComponentState,
  );

  const store = useStore();
  const { getViewPersistTarget } = useGetViewPersistTarget();
  const { setViewDraftFields } = useUpdateViewDraft();

  const saveViewFields = useCallback(
    async (
      viewFieldsToSave: Omit<ViewField, 'definition'>[],
    ): Promise<boolean> => {
      if (!canPersistChanges) {
        return false;
      }

      const currentViewId = store.get(currentViewIdCallbackState);

      if (!currentViewId) {
        return false;
      }

      const view = getViewFromState(currentViewId);

      if (!isDefined(view)) {
        return false;
      }

      if (getViewPersistTarget(currentViewId).target === 'viewDraft') {
        setViewDraftFields({
          viewId: currentViewId,
          viewFields: viewFieldsToSave,
        });
        return true;
      }

      const { viewFieldsToCreate, viewFieldsToUpdate } =
        computeViewFieldsToCreateAndUpdate({
          viewId: currentViewId,
          viewFieldsToSave,
          currentViewFields: view.viewFields,
        });

      const { commit, rollback } = optimisticUpdateInDraft({
        key: 'viewFields',
        items: viewFieldsToUpdate.map(({ input }) => ({
          id: input.id,
          ...input.update,
        })),
      });
      applyChanges();

      const results = await Promise.all([
        performViewFieldApiCreate({ inputs: viewFieldsToCreate }),
        performViewFieldApiUpdate(viewFieldsToUpdate),
      ]);

      const isSuccessful = results.every(
        ({ status }) => status === 'successful',
      );

      if (isSuccessful) {
        commit();
      } else {
        rollback();
      }

      return isSuccessful;
    },
    [
      store,
      canPersistChanges,
      performViewFieldApiCreate,
      currentViewIdCallbackState,
      getViewFromState,
      optimisticUpdateInDraft,
      applyChanges,
      performViewFieldApiUpdate,
      getViewPersistTarget,
      setViewDraftFields,
    ],
  );

  return {
    saveViewFields,
  };
};
