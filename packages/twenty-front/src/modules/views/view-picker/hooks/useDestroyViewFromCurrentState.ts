import { InboxViewContext } from '@/inbox/contexts/InboxViewContext';
import { useViewPickerViews } from '@/views/view-picker/hooks/useViewPickerViews';
import { getDefaultInboxView } from '@/inbox/utils/getDefaultInboxView';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { useCallback, useContext } from 'react';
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

  const { viewsOnCurrentObject, currentView } = useViewPickerViews();
  const inboxView = useContext(InboxViewContext);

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

    const shouldChangeView = viewPickerReferenceViewId === currentView?.id;

    const remainingViews = viewsOnCurrentObject.filter(
      (view) => view.id !== viewPickerReferenceViewId,
    );

    const isViewInScope = remainingViews.length < viewsOnCurrentObject.length;

    if (!isViewInScope || !isNonEmptyArray(remainingViews)) {
      return;
    }

    if (shouldChangeView) {
      const nextView = isDefined(inboxView)
        ? getDefaultInboxView({
            views: remainingViews,
            isChannel: isDefined(inboxView.channel),
          })
        : remainingViews[0];

      changeView(nextView.id);
    }

    await performViewApiDestroy({ id: viewPickerReferenceViewId });
    removeNavigationMenuItemsByViewIds([viewPickerReferenceViewId]);
  }, [
    currentView,
    closeAndResetViewPicker,
    changeView,
    performViewApiDestroy,
    removeNavigationMenuItemsByViewIds,
    store,
    viewPickerIsDirtyCallbackState,
    viewPickerIsPersistingCallbackState,
    viewPickerReferenceViewIdCallbackState,
    viewsOnCurrentObject,
    inboxView,
  ]);

  return {
    destroyViewFromCurrentState,
  };
};
