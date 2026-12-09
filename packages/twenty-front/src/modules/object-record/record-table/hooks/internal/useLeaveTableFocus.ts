import { useResetFocusStackToRecordIndex } from '@/object-record/record-index/hooks/useResetFocusStackToRecordIndex';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useLeaveTableKeyboardFocus } from '@/object-record/record-table/hooks/internal/useLeaveTableKeyboardFocus';
import { useActiveRecordTableRow } from '@/object-record/record-table/hooks/useActiveRecordTableRow';
import { RecordTableComponentInstanceContext } from '@/object-record/record-table/states/context/RecordTableComponentInstanceContext';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';

export const useLeaveTableFocus = (recordTableId?: string) => {
  const recordTableIdFromContext = useAvailableComponentInstanceIdOrThrow(
    RecordTableComponentInstanceContext,
    recordTableId,
  );

  const { resetRecordSelection } = useResetRecordSelection();

  const leaveTableKeyboardFocus = useLeaveTableKeyboardFocus(
    recordTableIdFromContext,
  );

  const { deactivateRecordTableRow } = useActiveRecordTableRow(
    recordTableIdFromContext,
  );

  const { resetFocusStackToRecordIndex } = useResetFocusStackToRecordIndex();

  return () => {
    leaveTableKeyboardFocus();

    resetRecordSelection();

    deactivateRecordTableRow();

    resetFocusStackToRecordIndex();
  };
};
