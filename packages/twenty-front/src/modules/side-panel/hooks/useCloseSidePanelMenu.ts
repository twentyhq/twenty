import { useStore } from 'jotai';
import { useCallback } from 'react';

import { commandMenuEditTargetSelector } from '@/command-menu-item/edit/states/commandMenuEditTargetSelector';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useResetRecordIndexSelection } from '@/object-record/record-index/hooks/useResetRecordIndexSelection';
import { SIDE_PANEL_FOCUS_ID } from '@/side-panel/constants/SidePanelFocusId';
import { isSidePanelClosingState } from '@/side-panel/states/isSidePanelClosingState';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { useCloseAnyOpenDropdown } from '@/ui/layout/dropdown/hooks/useCloseAnyOpenDropdown';
import { waitForSidePanelClose } from '@/ui/layout/side-panel/utils/waitForSidePanelClose';
import { useRemoveFocusItemFromFocusStackById } from '@/ui/utilities/focus/hooks/useRemoveFocusItemFromFocusStackById';

export const useCloseSidePanelMenu = () => {
  const store = useStore();
  const { closeAnyOpenDropdown } = useCloseAnyOpenDropdown();
  const { resetRecordIndexSelection } = useResetRecordIndexSelection();
  const { removeFocusItemFromFocusStackById } =
    useRemoveFocusItemFromFocusStackById();

  const closeSidePanelMenu = useCallback(async () => {
    if (!store.get(isSidePanelOpenedState.atom)) {
      return;
    }

    if (store.get(isLayoutCustomizationModeEnabledState.atom)) {
      const target = store.get(commandMenuEditTargetSelector.atom);
      resetRecordIndexSelection(
        target?.contextStoreInstanceId ?? MAIN_CONTEXT_STORE_INSTANCE_ID,
      );
    }

    store.set(isSidePanelOpenedState.atom, false);
    store.set(isSidePanelClosingState.atom, true);
    closeAnyOpenDropdown();
    removeFocusItemFromFocusStackById({ focusId: SIDE_PANEL_FOCUS_ID });

    await waitForSidePanelClose();
  }, [
    store,
    closeAnyOpenDropdown,
    resetRecordIndexSelection,
    removeFocusItemFromFocusStackById,
  ]);

  return { closeSidePanelMenu };
};
