import { useViewPickerViewsAtom } from '@/views/view-picker/hooks/useViewPickerViewsAtom';
import { useCallback } from 'react';
import { useStore } from 'jotai';

import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { usePerformViewApiUpdate } from '@/views/hooks/internal/usePerformViewApiUpdate';
import { useCanPersistViewChanges } from '@/views/hooks/useCanPersistViewChanges';
import { useCloseAndResetViewPicker } from '@/views/view-picker/hooks/useCloseAndResetViewPicker';
import { viewPickerInputNameComponentState } from '@/views/view-picker/states/viewPickerInputNameComponentState';
import { viewPickerIsDirtyComponentState } from '@/views/view-picker/states/viewPickerIsDirtyComponentState';
import { viewPickerIsPersistingComponentState } from '@/views/view-picker/states/viewPickerIsPersistingComponentState';
import { viewPickerModeComponentState } from '@/views/view-picker/states/viewPickerModeComponentState';
import { viewPickerReferenceViewIdComponentState } from '@/views/view-picker/states/viewPickerReferenceViewIdComponentState';
import { viewPickerSelectedIconComponentState } from '@/views/view-picker/states/viewPickerSelectedIconComponentState';
import { viewPickerIsPrivateComponentState } from '@/views/view-picker/states/viewPickerIsPrivateComponentState';

export const useUpdateViewFromCurrentState = () => {
  const { canPersistChanges } = useCanPersistViewChanges();
  const pickerAtom = useViewPickerViewsAtom();
  const { closeAndResetViewPicker } = useCloseAndResetViewPicker();

  const viewPickerInputNameCallbackState = useAtomComponentStateCallbackState(
    viewPickerInputNameComponentState,
  );

  const viewPickerSelectedIconCallbackState =
    useAtomComponentStateCallbackState(viewPickerSelectedIconComponentState);

  const viewPickerIsPersistingCallbackState =
    useAtomComponentStateCallbackState(viewPickerIsPersistingComponentState);

  const viewPickerIsDirtyCallbackState = useAtomComponentStateCallbackState(
    viewPickerIsDirtyComponentState,
  );

  const viewPickerModeCallbackState = useAtomComponentStateCallbackState(
    viewPickerModeComponentState,
  );

  const viewPickerReferenceViewIdCallbackState =
    useAtomComponentStateCallbackState(viewPickerReferenceViewIdComponentState);

  const viewPickerIsPrivateCallbackState = useAtomComponentStateCallbackState(
    viewPickerIsPrivateComponentState,
  );

  const { performViewApiUpdate } = usePerformViewApiUpdate();

  const store = useStore();

  const updateViewFromCurrentState = useCallback(async () => {
    const viewPickerReferenceViewId = store.get(
      viewPickerReferenceViewIdCallbackState,
    );
    const isViewInScope = store
      .get(pickerAtom)
      .views.some((view) => view.id === viewPickerReferenceViewId);

    if (!canPersistChanges || !isViewInScope) {
      closeAndResetViewPicker();
      return;
    }

    store.set(viewPickerIsPersistingCallbackState, true);
    store.set(viewPickerIsDirtyCallbackState, false);
    store.set(viewPickerModeCallbackState, 'list');

    const viewPickerInputName = store.get(viewPickerInputNameCallbackState);
    const viewPickerSelectedIcon = store.get(
      viewPickerSelectedIconCallbackState,
    );
    const isPrivate = store.get(viewPickerIsPrivateCallbackState);

    try {
      await performViewApiUpdate({
        id: viewPickerReferenceViewId,
        input: {
          name: viewPickerInputName,
          icon: viewPickerSelectedIcon,
          isPrivate,
        },
      });
    } finally {
      store.set(viewPickerIsPersistingCallbackState, false);
    }
  }, [
    canPersistChanges,
    pickerAtom,
    viewPickerIsPersistingCallbackState,
    viewPickerIsDirtyCallbackState,
    viewPickerModeCallbackState,
    closeAndResetViewPicker,
    viewPickerReferenceViewIdCallbackState,
    viewPickerInputNameCallbackState,
    viewPickerSelectedIconCallbackState,
    viewPickerIsPrivateCallbackState,
    performViewApiUpdate,
    store,
  ]);

  return {
    updateViewFromCurrentState,
  };
};
