import { useStore } from 'jotai';
import { useContext, useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { RecordBoardContext } from '@/object-record/record-board/contexts/RecordBoardContext';
import { focusedRecordBoardCardIndexesComponentState } from '@/object-record/record-board/states/focusedRecordBoardCardIndexesComponentState';
import { isRecordBoardCardFocusActiveComponentState } from '@/object-record/record-board/states/isRecordBoardCardFocusActiveComponentState';
import { isRecordIndexFocusRestoredWithoutScrollComponentState } from '@/object-record/record-index/states/isRecordIndexFocusRestoredWithoutScrollComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

export const RecordBoardScrollToFocusedCardEffect = () => {
  const { recordBoardId } = useContext(RecordBoardContext);

  const store = useStore();
  const isRecordIndexFocusRestoredWithoutScroll =
    useAtomComponentStateCallbackState(
      isRecordIndexFocusRestoredWithoutScrollComponentState,
      recordBoardId,
    );

  const focusedRecordBoardCardIndexesAtom = useAtomComponentStateCallbackState(
    focusedRecordBoardCardIndexesComponentState,
    recordBoardId,
  );

  const focusedRecordBoardCardIndexes = useAtomComponentStateValue(
    focusedRecordBoardCardIndexesComponentState,
    recordBoardId,
  );

  const isRecordBoardCardFocusActive = useAtomComponentStateValue(
    isRecordBoardCardFocusActiveComponentState,
    recordBoardId,
  );

  useEffect(() => {
    if (
      !isRecordBoardCardFocusActive ||
      !isDefined(focusedRecordBoardCardIndexes) ||
      store.get(isRecordIndexFocusRestoredWithoutScroll)
    ) {
      return;
    }

    const { rowIndex, columnIndex } = focusedRecordBoardCardIndexes;

    const focusElement = document.getElementById(
      `record-board-card-${columnIndex}-${rowIndex}`,
    );

    if (!focusElement) {
      return;
    }

    if (focusElement instanceof HTMLElement) {
      focusElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [
    focusedRecordBoardCardIndexes,
    isRecordBoardCardFocusActive,
    store,
    isRecordIndexFocusRestoredWithoutScroll,
  ]);

  useEffect(
    () =>
      store.sub(focusedRecordBoardCardIndexesAtom, () =>
        store.set(isRecordIndexFocusRestoredWithoutScroll, false),
      ),
    [
      store,
      focusedRecordBoardCardIndexesAtom,
      isRecordIndexFocusRestoredWithoutScroll,
    ],
  );

  return null;
};
