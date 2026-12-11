import { Key } from 'ts-key-enum';

import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { usePanePageScopedId } from '@/pane-page/hooks/usePanePageScopedId';
import { PageFocusId } from '@/types/PageFocusId';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';

export const RecordSelectionEscapeHotkeyEffect = () => {
  const recordIndexFocusId = usePanePageScopedId(PageFocusId.RecordIndex);

  const { resetRecordSelection } = useResetRecordSelection();

  useHotkeysOnFocusedElement({
    keys: [Key.Escape],
    callback: resetRecordSelection,
    focusId: recordIndexFocusId,
    dependencies: [resetRecordSelection],
  });

  return null;
};
