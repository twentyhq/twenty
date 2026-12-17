import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { useCallback } from 'react';
import { useStore } from 'jotai';

import { useOptimisticRemoveNavigationMenuItemsByViewId } from '@/navigation-menu-item/edit/hooks/useOptimisticRemoveNavigationMenuItemsByViewId';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { usePerformViewApiPersist } from '@/views/hooks/internal/usePerformViewApiPersist';
import { useChangeView } from '@/views/hooks/useChangeView';
import { useCloseAndResetViewPicker } from '@/views/view-picker/hooks/useCloseAndResetViewPicker';
import { viewPickerIsDirtyComponentState } from '@/views/view-picker/states/viewPickerIsDirtyComponentState';
import { viewPickerIsPersistingComponentState } from '@/views/view-picker/states/viewPickerIsPersistingComponentState';
import { viewPickerReferenceViewIdComponentState } from '@/views/view-picker/states/viewPickerReferenceViewIdComponentState';
import { getViewDeletionDecision } from '@/views/view-picker/utils/getViewDeletionDecision';

export const useDestroyViewFromCurrentState = (viewBarInstanceId?: string) => {
  const { closeAndResetViewPicker } = useCloseAndResetViewPicker();
  const { enqueueToast } = useToast();

  const viewPickerIsPersistingCallbackState =
    useAtomComponentStateCallbackState(
      viewPickerIsPersistingComponentState,
      viewBarInstanceId,
    );

  const viewPickerIsDirtyCallbackState = useAtomComponentStateCallbackState(
    viewPickerIsDirtyComponentState,
    viewBarInstanceId,
  );

  const viewPickerReferenceViewIdCallbackState =
    useAtomComponentStateCallbackState(
      viewPickerReferenceViewIdComponentState,
      viewBarInstanceId,
    );

  const {
    objectMetadataItem: { id: objectMetadataItemId },
    viewScopeAtom,
  } = useRecordIndexContextOrThrow();
  const currentViewIdCallbackState = useAtomComponentStateCallbackState(
    contextStoreCurrentViewIdComponentState,
  );

  const { changeView } = useChangeView();

  const { performViewApiDestroy } = usePerformViewApiPersist();
  const { removeNavigationMenuItemsByViewIds } =
    useOptimisticRemoveNavigationMenuItemsByViewId();

  const store = useStore();

  const destroyViewFromCurrentState = useCallback(async () => {
    const viewId = store.get(viewPickerReferenceViewIdCallbackState);
    const source = isDefined(viewScopeAtom)
      ? { viewScope: store.get(viewScopeAtom) }
      : {
          objectViews: store.get(
            viewsFromObjectMetadataItemFamilySelector.selectorFamily({
              objectMetadataItemId,
            }),
          ),
        };
    const decision = getViewDeletionDecision({
      viewId,
      currentViewId: store.get(currentViewIdCallbackState),
      ...source,
    });

    if (decision.status !== 'allowed') {
      enqueueToast({
        status: 'error',
        children:
          decision.status === 'stale'
            ? t`The view list changed. Reopen it and try again.`
            : t`Cannot delete the only view`,
      });
      return;
    }

    store.set(viewPickerIsPersistingCallbackState, true);
    closeAndResetViewPicker();
    store.set(viewPickerIsDirtyCallbackState, false);

    if (isDefined(decision.nextViewId)) {
      changeView(decision.nextViewId);
    }

    await performViewApiDestroy({ id: viewId });
    removeNavigationMenuItemsByViewIds([viewId]);
  }, [
    currentViewIdCallbackState,
    closeAndResetViewPicker,
    changeView,
    enqueueToast,
    performViewApiDestroy,
    removeNavigationMenuItemsByViewIds,
    store,
    viewPickerIsDirtyCallbackState,
    viewPickerIsPersistingCallbackState,
    viewPickerReferenceViewIdCallbackState,
    objectMetadataItemId,
    viewScopeAtom,
  ]);

  return {
    destroyViewFromCurrentState,
  };
};
