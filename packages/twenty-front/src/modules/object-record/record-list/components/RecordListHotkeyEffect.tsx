import { useOpenRecordFromIndexView } from '@/object-record/record-index/hooks/useOpenRecordFromIndexView';
import { useFocusedRecordListRow } from '@/object-record/record-list/hooks/useFocusedRecordListRow';
import { useRecordListHotkeys } from '@/object-record/record-list/hooks/useRecordListHotkeys';
import { RecordListComponentInstanceContext } from '@/object-record/record-list/states/contexts/RecordListComponentInstanceContext';
import { focusedRecordListRowRecordIdComponentState } from '@/object-record/record-list/states/focusedRecordListRowRecordIdComponentState';
import { recordListNavigableRecordIdsComponentSelector } from '@/object-record/record-list/states/selectors/recordListNavigableRecordIdsComponentSelector';
import { getRecordListRowFocusId } from '@/object-record/record-list/utils/getRecordListRowFocusId';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useToggleRecordSelection } from '@/object-record/record-selection/hooks/useToggleRecordSelection';
import { usePanePageScopedId } from '@/pane-page/hooks/usePanePageScopedId';
import { PageFocusId } from '@/types/PageFocusId';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';
import { isKeyboardEventTargetActivatedByEnter } from '@/ui/utilities/hotkey/utils/isKeyboardEventTargetActivatedByEnter';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { Key } from 'ts-key-enum';
import { isDefined } from 'twenty-shared/utils';

export const RecordListHotkeyEffect = () => {
  const recordListId = useAvailableComponentInstanceIdOrThrow(
    RecordListComponentInstanceContext,
  );

  const recordIndexFocusId = usePanePageScopedId(PageFocusId.RecordIndex);
  const recordListRowFocusId = getRecordListRowFocusId({ recordListId });

  const store = useStore();

  const focusedRecordListRowRecordId = useAtomComponentStateCallbackState(
    focusedRecordListRowRecordIdComponentState,
  );
  const recordListNavigableRecordIds = useAtomComponentSelectorCallbackState(
    recordListNavigableRecordIdsComponentSelector,
  );

  const { unfocusRecordListRow } = useFocusedRecordListRow();
  const { toggleRecordSelection } = useToggleRecordSelection();
  const { resetRecordSelection } = useResetRecordSelection();
  const { openRecordFromIndexView } = useOpenRecordFromIndexView();

  const getFocusedRecordId = () => {
    const focusedRecordId = store.get(focusedRecordListRowRecordId);

    if (
      !isDefined(focusedRecordId) ||
      !store.get(recordListNavigableRecordIds).includes(focusedRecordId)
    ) {
      return undefined;
    }

    return focusedRecordId;
  };

  const handleSelectRow = ({
    shouldSelectRange,
  }: {
    shouldSelectRange: boolean;
  }) => {
    const recordId = getFocusedRecordId();

    if (!isDefined(recordId)) {
      return;
    }

    toggleRecordSelection({ recordId, shouldSelectRange });
  };

  const handleOpenRecord = () => {
    const recordId = getFocusedRecordId();

    if (!isDefined(recordId)) {
      return;
    }

    resetRecordSelection();
    openRecordFromIndexView({ recordId });
  };

  const handleOpenRecordBesideCurrentPage = () => {
    const recordId = getFocusedRecordId();

    if (!isDefined(recordId)) {
      return;
    }

    openRecordFromIndexView({ recordId, shouldOpenBesideCurrentPage: true });
  };

  const handleEscape = () => {
    unfocusRecordListRow();
    resetRecordSelection();
  };

  useRecordListHotkeys(recordIndexFocusId);
  useRecordListHotkeys(recordListRowFocusId);

  useHotkeysOnFocusedElement({
    keys: ['x'],
    callback: () => handleSelectRow({ shouldSelectRange: false }),
    focusId: recordListRowFocusId,
    dependencies: [handleSelectRow, recordListRowFocusId],
  });

  useHotkeysOnFocusedElement({
    keys: [`${Key.Shift}+x`],
    callback: () => handleSelectRow({ shouldSelectRange: true }),
    focusId: recordListRowFocusId,
    dependencies: [handleSelectRow, recordListRowFocusId],
  });

  useHotkeysOnFocusedElement({
    keys: [Key.Enter],
    callback: handleOpenRecord,
    focusId: recordListRowFocusId,
    dependencies: [handleOpenRecord, recordListRowFocusId],
    options: {
      ignoreEventWhen: isKeyboardEventTargetActivatedByEnter,
    },
  });

  useHotkeysOnFocusedElement({
    keys: [`${Key.Control}+${Key.Enter}`, `${Key.Meta}+${Key.Enter}`],
    callback: handleOpenRecordBesideCurrentPage,
    focusId: recordListRowFocusId,
    dependencies: [handleOpenRecordBesideCurrentPage, recordListRowFocusId],
  });

  useHotkeysOnFocusedElement({
    keys: [Key.Escape],
    callback: handleEscape,
    focusId: recordListRowFocusId,
    dependencies: [handleEscape, recordListRowFocusId],
  });

  return null;
};
