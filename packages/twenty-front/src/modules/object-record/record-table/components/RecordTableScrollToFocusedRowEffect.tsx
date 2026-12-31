import { isRecordIndexFocusRestoredWithoutScrollComponentState } from '@/object-record/record-index/states/isRecordIndexFocusRestoredWithoutScrollComponentState';
import { recordIndexAllRecordIdsComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { RECORD_TABLE_ROW_HEIGHT } from '@/object-record/record-table/constants/RecordTableRowHeight';
import { useRecordTableContextOrThrow } from '@/object-record/record-table/contexts/RecordTableContext';
import { getRecordTableCellId } from '@/object-record/record-table/utils/getRecordTableCellId';
import { focusedRecordTableRowIndexComponentState } from '@/object-record/record-table/states/focusedRecordTableRowIndexComponentState';
import { isRecordTableRowFocusActiveComponentState } from '@/object-record/record-table/states/isRecordTableRowFocusActiveComponentState';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useStore } from 'jotai';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const RecordTableScrollToFocusedRowEffect = () => {
  const { recordTableId } = useRecordTableContextOrThrow();

  const store = useStore();
  const isRecordIndexFocusRestoredWithoutScroll =
    useAtomComponentStateCallbackState(
      isRecordIndexFocusRestoredWithoutScrollComponentState,
      recordTableId,
    );

  const focusedRecordTableRowIndexAtom = useAtomComponentStateCallbackState(
    focusedRecordTableRowIndexComponentState,
    recordTableId,
  );

  const focusedRecordTableRowIndex = useAtomComponentStateValue(
    focusedRecordTableRowIndexComponentState,
    recordTableId,
  );

  const isRecordTableRowFocusActive = useAtomComponentStateValue(
    isRecordTableRowFocusActiveComponentState,
    recordTableId,
  );

  const allRecordIds = useAtomComponentSelectorValue(
    recordIndexAllRecordIdsComponentSelector,
    recordTableId,
  );

  useEffect(() => {
    if (
      !isRecordTableRowFocusActive ||
      !isDefined(focusedRecordTableRowIndex) ||
      !allRecordIds?.length ||
      store.get(isRecordIndexFocusRestoredWithoutScroll)
    ) {
      return;
    }

    const recordId = allRecordIds[focusedRecordTableRowIndex];

    if (!recordId) {
      return;
    }

    const focusElement = document.getElementById(
      getRecordTableCellId({ recordTableId, columnIndex: 0, recordId }),
    );

    if (!focusElement) {
      return;
    }

    focusElement.style.scrollMarginBottom = `${RECORD_TABLE_ROW_HEIGHT}px`;
    focusElement.style.scrollMarginTop = `${RECORD_TABLE_ROW_HEIGHT}px`;

    focusElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    return () => {
      if (isDefined(focusElement)) {
        focusElement.style.scrollMarginBottom = '';
      }
    };
  }, [
    recordTableId,
    focusedRecordTableRowIndex,
    isRecordTableRowFocusActive,
    allRecordIds,
    store,
    isRecordIndexFocusRestoredWithoutScroll,
  ]);

  useEffect(
    () =>
      store.sub(focusedRecordTableRowIndexAtom, () =>
        store.set(isRecordIndexFocusRestoredWithoutScroll, false),
      ),
    [
      store,
      focusedRecordTableRowIndexAtom,
      isRecordIndexFocusRestoredWithoutScroll,
    ],
  );

  return null;
};
