import { COMMAND_MENU_DROPDOWN_CLICK_OUTSIDE_ID } from '@/command-menu-item/constants/CommandMenuDropdownClickOutsideId';
import { COMMAND_MENU_CLICK_OUTSIDE_ID } from '@/command-menu/constants/CommandMenuClickOutsideId';
import { RECORD_TABLE_CLICK_OUTSIDE_LISTENER_ID } from '@/object-record/record-table/constants/RecordTableClickOutsideListenerId';
import { SIDE_PANEL_CLICK_OUTSIDE_ID } from '@/side-panel/constants/SidePanelClickOutsideId';
import { useRecordTableContextOrThrow } from '@/object-record/record-table/contexts/RecordTableContext';
import { useLeaveTableFocus } from '@/object-record/record-table/hooks/internal/useLeaveTableFocus';
import { useLeaveTableKeyboardFocus } from '@/object-record/record-table/hooks/internal/useLeaveTableKeyboardFocus';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { isOutsideFocusedPane } from '@/pane-page/utils/isOutsideFocusedPane';
import { DIALOG_BACKDROP_CLICK_OUTSIDE_ID } from '@/ui/layout/dialog/constants/DialogBackdropClickOutsideId';
import { PAGE_ACTION_CONTAINER_CLICK_OUTSIDE_ID } from '@/ui/layout/page/constants/PageActionContainerClickOutsideId';
import { currentFocusedItemSelector } from '@/ui/utilities/focus/states/currentFocusedItemSelector';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { useListenClickOutside } from '@/ui/utilities/pointer-event/hooks/useListenClickOutside';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useContext } from 'react';

type RecordTableBodyFocusClickOutsideEffectProps = {
  tableBodyRef: React.RefObject<HTMLDivElement | null>;
};

export const RecordTableBodyFocusClickOutsideEffect = ({
  tableBodyRef,
}: RecordTableBodyFocusClickOutsideEffectProps) => {
  const { recordTableId } = useRecordTableContextOrThrow();

  const leaveTableFocus = useLeaveTableFocus(recordTableId);
  const leaveTableKeyboardFocus = useLeaveTableKeyboardFocus(recordTableId);
  const pane = useContext(PaneContext);

  const currentFocusedItem = useAtomStateValue(currentFocusedItemSelector);

  const componentType = currentFocusedItem?.componentInstance.componentType;

  useListenClickOutside({
    excludedClickOutsideIds: [
      COMMAND_MENU_DROPDOWN_CLICK_OUTSIDE_ID,
      COMMAND_MENU_CLICK_OUTSIDE_ID,
      PAGE_ACTION_CONTAINER_CLICK_OUTSIDE_ID,
      DIALOG_BACKDROP_CLICK_OUTSIDE_ID,
      SIDE_PANEL_CLICK_OUTSIDE_ID,
    ],
    listenerId: RECORD_TABLE_CLICK_OUTSIDE_LISTENER_ID,
    refs: [tableBodyRef],
    callback: () => {
      if (
        componentType !== FocusComponentType.PAGE &&
        componentType !== FocusComponentType.RECORD_TABLE &&
        componentType !== FocusComponentType.RECORD_TABLE_ROW &&
        componentType !== FocusComponentType.RECORD_TABLE_CELL
      ) {
        return;
      }

      if (isOutsideFocusedPane(pane)) {
        leaveTableKeyboardFocus();

        return;
      }

      leaveTableFocus();
    },
  });

  return <></>;
};
