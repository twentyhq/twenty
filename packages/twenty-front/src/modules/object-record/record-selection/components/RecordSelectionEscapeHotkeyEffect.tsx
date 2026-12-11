import { Key } from 'ts-key-enum';

import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { recordIndexFocusIdComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexFocusIdComponentSelector';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';

export const RecordSelectionEscapeHotkeyEffect = () => {
  const recordIndexFocusId = useAtomComponentSelectorValue(
    recordIndexFocusIdComponentSelector,
  );

  const { resetRecordSelection } = useResetRecordSelection();

  useHotkeysOnFocusedElement({
    keys: [Key.Escape],
    callback: resetRecordSelection,
    focusId: recordIndexFocusId,
    dependencies: [resetRecordSelection],
  });

  return null;
};
