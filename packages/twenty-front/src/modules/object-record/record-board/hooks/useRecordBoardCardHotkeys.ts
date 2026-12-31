import { RecordBoardContext } from '@/object-record/record-board/contexts/RecordBoardContext';
import { useActiveRecordBoardCard } from '@/object-record/record-board/hooks/useActiveRecordBoardCard';
import { useFocusedRecordBoardCard } from '@/object-record/record-board/hooks/useFocusedRecordBoardCard';
import { useOpenRecordFromIndexView } from '@/object-record/record-index/hooks/useOpenRecordFromIndexView';
import { useRecordBoardSelectAllHotkeys } from '@/object-record/record-board/hooks/useRecordBoardSelectAllHotkeys';
import { useToggleRecordSelection } from '@/object-record/record-selection/hooks/useToggleRecordSelection';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { RecordBoardCardContext } from '@/object-record/record-board/record-board-card/contexts/RecordBoardCardContext';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';
import { useContext } from 'react';
import { Key } from 'ts-key-enum';

export const useRecordBoardCardHotkeys = (focusId: string) => {
  const { recordBoardId } = useContext(RecordBoardContext);
  const { recordId, rowIndex, columnIndex } = useContext(
    RecordBoardCardContext,
  );

  const { openRecordFromIndexView } = useOpenRecordFromIndexView();
  const { activateBoardCard } = useActiveRecordBoardCard();
  const { toggleRecordSelection } = useToggleRecordSelection(recordBoardId);

  const { resetRecordSelection } = useResetRecordSelection();
  const { unfocusBoardCard } = useFocusedRecordBoardCard(recordBoardId);

  const handleSelectCard = () => {
    toggleRecordSelection({ recordId });
  };

  const handleSelectCardWithShift = () => {
    toggleRecordSelection({ recordId, shouldSelectRange: true });
  };

  const handleOpenRecord = ({
    shouldOpenBesideCurrentPage,
  }: {
    shouldOpenBesideCurrentPage: boolean;
  }) => {
    openRecordFromIndexView({ recordId, shouldOpenBesideCurrentPage });

    activateBoardCard({
      rowIndex,
      columnIndex,
    });
  };

  const handleEscape = () => {
    unfocusBoardCard();

    resetRecordSelection();
  };

  useHotkeysOnFocusedElement({
    keys: ['x'],
    callback: handleSelectCard,
    focusId,
    dependencies: [handleSelectCard],
  });

  useHotkeysOnFocusedElement({
    keys: [`${Key.Shift}+x`],
    callback: handleSelectCardWithShift,
    focusId,
    dependencies: [handleSelectCardWithShift],
  });

  useHotkeysOnFocusedElement({
    keys: [Key.Enter],
    callback: () => handleOpenRecord({ shouldOpenBesideCurrentPage: false }),
    focusId,
    dependencies: [handleOpenRecord],
  });

  useHotkeysOnFocusedElement({
    keys: [`${Key.Control}+${Key.Enter}`, `${Key.Meta}+${Key.Enter}`],
    callback: () => handleOpenRecord({ shouldOpenBesideCurrentPage: true }),
    focusId,
    dependencies: [handleOpenRecord],
  });

  useHotkeysOnFocusedElement({
    keys: [Key.Escape],
    callback: handleEscape,
    focusId,
    dependencies: [handleEscape],
  });

  useRecordBoardSelectAllHotkeys({
    recordBoardId,
    focusId,
  });
};
