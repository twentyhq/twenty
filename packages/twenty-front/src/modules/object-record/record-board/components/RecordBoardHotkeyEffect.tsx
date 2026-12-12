import { useContext } from 'react';
import { Key } from 'ts-key-enum';

import { RecordBoardContext } from '@/object-record/record-board/contexts/RecordBoardContext';
import { useRecordBoardCardNavigation } from '@/object-record/record-board/hooks/useRecordBoardCardNavigation';
import { useRecordBoardSelectAllHotkeys } from '@/object-record/record-board/hooks/useRecordBoardSelectAllHotkeys';
import { usePanePageScopedId } from '@/pane-page/hooks/usePanePageScopedId';
import { PageFocusId } from '@/types/PageFocusId';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';

export const RecordBoardHotkeyEffect = () => {
  const recordIndexFocusId = usePanePageScopedId(PageFocusId.RecordIndex);

  const { recordBoardId } = useContext(RecordBoardContext);

  const { move } = useRecordBoardCardNavigation(recordBoardId);

  useHotkeysOnFocusedElement({
    keys: [Key.ArrowLeft, Key.ArrowUp, Key.ArrowDown, Key.ArrowRight],
    callback: () => {
      move('down');
    },
    focusId: recordIndexFocusId,
    dependencies: [move],
  });

  useRecordBoardSelectAllHotkeys({
    recordBoardId,
    focusId: recordIndexFocusId,
  });

  return null;
};
