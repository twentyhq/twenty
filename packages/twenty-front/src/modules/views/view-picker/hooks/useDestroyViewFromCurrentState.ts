import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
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
    store.set(viewPickerIsPersistingCallbackState, true);
    closeAndResetViewPicker();
    store.set(viewPickerIsDirtyCallbackState, false);

    const viewPickerReferenceViewId = store.get(
      viewPickerReferenceViewIdCallbackState,
    );

    const currentViewId = store.get(currentViewIdCallbackState);
    const viewScope = isDefined(viewScopeAtom)
      ? store.get(viewScopeAtom)
      : undefined;

    if (
      isDefined(viewScopeAtom) &&
      (!isDefined(viewScope) || viewScope.currentView.id !== currentViewId)
    ) {
      return;
    }

    const views =
      viewScope?.views ??
      store.get(
        viewsFromObjectMetadataItemFamilySelector.selectorFamily({
          objectMetadataItemId,
        }),
      );
    const remainingViews = views.filter(
      (view) => view.id !== viewPickerReferenceViewId,
    );

    const isViewInScope = remainingViews.length < views.length;

    if (!isViewInScope || !isNonEmptyArray(remainingViews)) {
      return;
    }

    if (viewPickerReferenceViewId === currentViewId) {
      changeView(viewScope?.fallbackViewId ?? remainingViews[0].id);
    }

    await performViewApiDestroy({ id: viewPickerReferenceViewId });
    removeNavigationMenuItemsByViewIds([viewPickerReferenceViewId]);
  }, [
    currentViewIdCallbackState,
    closeAndResetViewPicker,
    changeView,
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
