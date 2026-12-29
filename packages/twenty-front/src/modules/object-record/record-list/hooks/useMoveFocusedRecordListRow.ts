import { useFocusedRecordListRow } from '@/object-record/record-list/hooks/useFocusedRecordListRow';
import { RecordListComponentInstanceContext } from '@/object-record/record-list/states/contexts/RecordListComponentInstanceContext';
import { focusedRecordListRowRecordIdComponentState } from '@/object-record/record-list/states/focusedRecordListRowRecordIdComponentState';
import { recordListNavigableRecordIdsComponentSelector } from '@/object-record/record-list/states/selectors/recordListNavigableRecordIdsComponentSelector';
import { type RecordListRowFocusDirection } from '@/object-record/record-list/types/RecordListRowFocusDirection';
import { getRecordListRowRecordIdToFocus } from '@/object-record/record-list/utils/getRecordListRowRecordIdToFocus';
import { moveRecordListDomFocusToRow } from '@/object-record/record-list/utils/moveRecordListDomFocusToRow';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useMoveFocusedRecordListRow = () => {
  const recordListId = useAvailableComponentInstanceIdOrThrow(
    RecordListComponentInstanceContext,
  );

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
      moveRecordListDomFocusToRow({
        recordListId,
        recordId: recordIdToFocus,
      });
    },
    [
      focusRecordListRow,
      focusedRecordListRowRecordId,
      recordListId,
      recordListNavigableRecordIds,
      store,
    ],
  );

  return { moveFocusedRecordListRow };
};
