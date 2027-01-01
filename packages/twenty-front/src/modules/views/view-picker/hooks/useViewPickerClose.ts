import { useStore } from 'jotai';
import { useCallback } from 'react';

import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useUpdateViewFromCurrentState } from '@/views/view-picker/hooks/useUpdateViewFromCurrentState';
import { viewPickerModeComponentState } from '@/views/view-picker/states/viewPickerModeComponentState';

export const useViewPickerClose = () => {
  const store = useStore();
  const viewPickerModeCallbackState = useAtomComponentStateCallbackState(
    viewPickerModeComponentState,
  );
  const { updateViewFromCurrentState } = useUpdateViewFromCurrentState();

  const handleClose = useCallback(async () => {
    if (store.get(viewPickerModeCallbackState) === 'edit') {
      return updateViewFromCurrentState();
    }

    store.set(viewPickerModeCallbackState, 'list');
  }, [store, updateViewFromCurrentState, viewPickerModeCallbackState]);

  return { handleClose };
};
