import { useStore } from 'jotai';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { getPanePageScopedId } from '@/pane-page/utils/getPanePageScopedId';
import { PageFocusId } from '@/types/PageFocusId';
import { useResetFocusStackToFocusItem } from '@/ui/utilities/focus/hooks/useResetFocusStackToFocusItem';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';

export const useResetFocusStackToRecordIndex = () => {
  const store = useStore();
  const contextStoreInstanceId = useContextStoreInstanceId();
  const pane = useContext(PaneContext);

  const { resetFocusStackToFocusItem } = useResetFocusStackToFocusItem();

  const resetFocusStackToRecordIndex = ({
    shouldKeepItemsAbovePage = false,
  }: { shouldKeepItemsAbovePage?: boolean } = {}) => {
    const recordIndexFocusId = getPanePageScopedId({
      id: PageFocusId.RecordIndex,
      panePageId: store.get(
        contextStoreEntryIdByInstanceIdFamilyState.atomFamily(
          isDefined(pane)
            ? contextStoreInstanceId
            : MAIN_CONTEXT_STORE_INSTANCE_ID,
        ),
      ),
    });

    resetFocusStackToFocusItem({
      shouldKeepItemsAbovePage,
      focusStackItem: {
        focusId: recordIndexFocusId,
        componentInstance: {
          componentType: FocusComponentType.PAGE,
          componentInstanceId: recordIndexFocusId,
        },
        globalHotkeysConfig: {
          enableGlobalHotkeysWithModifiers: true,
          enableGlobalHotkeysConflictingWithKeyboard: true,
        },
      },
    });
  };

  return {
    resetFocusStackToRecordIndex,
  };
};
