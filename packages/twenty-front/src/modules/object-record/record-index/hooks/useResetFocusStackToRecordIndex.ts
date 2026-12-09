import { useStore } from 'jotai';

import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { getRecordIndexFocusId } from '@/object-record/record-index/utils/getRecordIndexFocusId';
import { useResetFocusStackToFocusItem } from '@/ui/utilities/focus/hooks/useResetFocusStackToFocusItem';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';

export const useResetFocusStackToRecordIndex = () => {
  const store = useStore();
  const contextStoreInstanceId = useContextStoreInstanceId();

  const { resetFocusStackToFocusItem } = useResetFocusStackToFocusItem();

  const resetFocusStackToRecordIndex = ({
    shouldKeepItemsAbovePage = false,
  }: { shouldKeepItemsAbovePage?: boolean } = {}) => {
    const recordIndexFocusId = getRecordIndexFocusId({
      panePageId: store.get(
        contextStoreEntryIdByInstanceIdFamilyState.atomFamily(
          contextStoreInstanceId,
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
