import { useFocusedRecordListRow } from '@/object-record/record-list/hooks/useFocusedRecordListRow';
import { focusedRecordListRowRecordIdComponentState } from '@/object-record/record-list/states/focusedRecordListRowRecordIdComponentState';
import { recordListNavigableRecordIdsComponentSelector } from '@/object-record/record-list/states/selectors/recordListNavigableRecordIdsComponentSelector';
import { type RecordListRowFocusDirection } from '@/object-record/record-list/types/RecordListRowFocusDirection';
import { getRecordListRowRecordIdToFocus } from '@/object-record/record-list/utils/getRecordListRowRecordIdToFocus';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useMoveFocusedRecordListRow = () => {
  const store = useStore();

  const focusedRecordListRowRecordId = useAtomComponentStateCallbackState(
    focusedRecordListRowRecordIdComponentState,
  );

  const recordListNavigableRecordIds = useAtomComponentSelectorCallbackState(
    recordListNavigableRecordIdsComponentSelector,
  );

  const { focusRecordListRow } = useFocusedRecordListRow();

  const moveFocusedRecordListRow = useCallback(
    (direction: RecordListRowFocusDirection) => {
      const recordIdToFocus = getRecordListRowRecordIdToFocus({
        recordIds: store.get(recordListNavigableRecordIds),
        focusedRecordId: store.get(focusedRecordListRowRecordId),
        direction,
      });

      if (!isDefined(recordIdToFocus)) {
        return;
      }

      focusRecordListRow(recordIdToFocus);
    },
    [
      focusRecordListRow,
      focusedRecordListRowRecordId,
      recordListNavigableRecordIds,
      store,
    ],
  );

  return { moveFocusedRecordListRow };
};
