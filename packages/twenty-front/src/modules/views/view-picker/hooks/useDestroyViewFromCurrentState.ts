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
import { useViewPickerViewsAtom } from '@/views/view-picker/hooks/useViewPickerViewsAtom';
import { viewPickerReferenceViewIdComponentState } from '@/views/view-picker/states/viewPickerReferenceViewIdComponentState';
import { getViewDeletionDecision } from '@/views/view-picker/utils/getViewDeletionDecision';

export const useDestroyViewFromCurrentState = () => {
  const { closeAndResetViewPicker } = useCloseAndResetViewPicker();
  const { enqueueToast } = useToast();

  const pickerAtom = useViewPickerViewsAtom();
  const dirtyAtom = useAtomComponentStateCallbackState(
    viewPickerIsDirtyComponentState,
  );
  const referenceViewIdAtom = useAtomComponentStateCallbackState(
    viewPickerReferenceViewIdComponentState,
  );

  const { changeView } = useChangeView();

  const { performViewApiDestroy } = usePerformViewApiPersist();
  const { removeNavigationMenuItemsByViewIds } =
    useOptimisticRemoveNavigationMenuItemsByViewId();

  const store = useStore();

  const destroyViewFromCurrentState = useCallback(async () => {
    const viewId = store.get(referenceViewIdAtom);
    const decision = getViewDeletionDecision({
      viewId,
      ...store.get(pickerAtom),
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

    closeAndResetViewPicker();
    store.set(dirtyAtom, false);

    if (isDefined(decision.nextViewId)) {
      changeView(decision.nextViewId);
    }

    await performViewApiDestroy({ id: viewId });
    removeNavigationMenuItemsByViewIds([viewId]);
  }, [
    pickerAtom,
    closeAndResetViewPicker,
    changeView,
    enqueueToast,
    performViewApiDestroy,
    removeNavigationMenuItemsByViewIds,
    store,
    dirtyAtom,
    referenceViewIdAtom,
  ]);

  return {
    destroyViewFromCurrentState,
  };
};
