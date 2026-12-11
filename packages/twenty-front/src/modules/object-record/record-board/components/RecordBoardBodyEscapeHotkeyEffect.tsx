import { useContext } from 'react';
import { Key } from 'ts-key-enum';

import { RecordBoardContext } from '@/object-record/record-board/contexts/RecordBoardContext';
import { useFocusedRecordBoardCard } from '@/object-record/record-board/hooks/useFocusedRecordBoardCard';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useResetFocusStackToRecordIndex } from '@/object-record/record-index/hooks/useResetFocusStackToRecordIndex';
import { recordIndexFocusIdComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexFocusIdComponentSelector';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';

export const RecordBoardBodyEscapeHotkeyEffect = () => {
  const recordIndexFocusId = useAtomComponentSelectorValue(
    recordIndexFocusIdComponentSelector,
  );

  const { recordBoardId } = useContext(RecordBoardContext);

  const { resetRecordSelection } = useResetRecordSelection(recordBoardId);
  const { unfocusBoardCard } = useFocusedRecordBoardCard(recordBoardId);
  const { resetFocusStackToRecordIndex } = useResetFocusStackToRecordIndex();

  const handleEscape = () => {
    unfocusBoardCard();

    resetRecordSelection();

    resetFocusStackToRecordIndex();
  };

  useHotkeysOnFocusedElement({
    keys: [Key.Escape],
    callback: handleEscape,
    focusId: recordIndexFocusId,
    dependencies: [handleEscape],
  });

  return null;
};
