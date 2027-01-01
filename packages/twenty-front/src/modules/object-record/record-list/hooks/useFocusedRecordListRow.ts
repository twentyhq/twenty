import { RecordListComponentInstanceContext } from '@/object-record/record-list/states/contexts/RecordListComponentInstanceContext';
import { focusedRecordListRowRecordIdComponentState } from '@/object-record/record-list/states/focusedRecordListRowRecordIdComponentState';
import { getRecordListRowFocusId } from '@/object-record/record-list/utils/getRecordListRowFocusId';
import { usePushFocusItemToFocusStack } from '@/ui/utilities/focus/hooks/usePushFocusItemToFocusStack';
import { useRemoveFocusItemFromFocusStackById } from '@/ui/utilities/focus/hooks/useRemoveFocusItemFromFocusStackById';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { useCallback } from 'react';

export const useFocusedRecordListRow = (recordListIdFromProps?: string) => {
  const recordListId = useAvailableComponentInstanceIdOrThrow(
    RecordListComponentInstanceContext,
    recordListIdFromProps,
  );

  const store = useStore();

  const focusedRecordListRowRecordId = useAtomComponentStateCallbackState(
    focusedRecordListRowRecordIdComponentState,
    recordListId,
  );

  const { pushFocusItemToFocusStack } = usePushFocusItemToFocusStack();
  const { removeFocusItemFromFocusStackById } =
    useRemoveFocusItemFromFocusStackById();

  const focusRecordListRow = useCallback(
    (recordId: string) => {
      const focusId = getRecordListRowFocusId({ recordListId });

      pushFocusItemToFocusStack({
        focusId,
        component: {
          type: FocusComponentType.RECORD_LIST_ROW,
          instanceId: focusId,
        },
      });

      store.set(focusedRecordListRowRecordId, recordId);
    },
    [
      focusedRecordListRowRecordId,
      pushFocusItemToFocusStack,
      recordListId,
      store,
    ],
  );

  const unfocusRecordListRow = useCallback(() => {
    removeFocusItemFromFocusStackById({
      focusId: getRecordListRowFocusId({ recordListId }),
    });

    store.set(focusedRecordListRowRecordId, null);
  }, [
    focusedRecordListRowRecordId,
    recordListId,
    removeFocusItemFromFocusStackById,
    store,
  ]);

  return { focusRecordListRow, unfocusRecordListRow };
};
