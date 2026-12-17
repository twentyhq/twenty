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
    const viewPickerReferenceViewId = store.get(
      viewPickerReferenceViewIdCallbackState,
    );

    const currentViewId = store.get(currentViewIdCallbackState);
    const viewScope = isDefined(viewScopeAtom)
      ? store.get(viewScopeAtom)
      : undefined;

    const views = isDefined(viewScopeAtom)
      ? viewScope?.views
      : store.get(
          viewsFromObjectMetadataItemFamilySelector.selectorFamily({
            objectMetadataItemId,
          }),
        );
    const hasViewChanged =
      isDefined(viewScope) && viewScope.currentView.id !== currentViewId;

    if (
      hasViewChanged ||
      !isDefined(views) ||
      !views.some((view) => view.id === viewPickerReferenceViewId)
    ) {
      enqueueToast({
        status: 'error',
        children: t`The view list changed. Reopen it and try again.`,
      });
      return;
    }

    const remainingView = views.find(
      (view) => view.id !== viewPickerReferenceViewId,
    );

    if (!isDefined(remainingView)) {
      enqueueToast({
        status: 'error',
        children: t`Cannot delete the only view`,
      });
      return;
    }

    store.set(viewPickerIsPersistingCallbackState, true);
    closeAndResetViewPicker();
    store.set(viewPickerIsDirtyCallbackState, false);

    if (viewPickerReferenceViewId === currentViewId) {
      changeView(viewScope?.fallbackViewId ?? remainingView.id);
    }

    await performViewApiDestroy({ id: viewPickerReferenceViewId });
    removeNavigationMenuItemsByViewIds([viewPickerReferenceViewId]);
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
