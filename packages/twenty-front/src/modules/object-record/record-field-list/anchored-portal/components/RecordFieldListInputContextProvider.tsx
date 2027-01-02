import { recordFieldListCellEditModePositionComponentState } from '@/object-record/record-field-list/states/recordFieldListCellEditModePositionComponentState';
import { FieldInputEventContextProvider } from '@/object-record/record-field/ui/components/FieldInputEventContextProvider';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { useOpenFieldInputEditMode } from '@/object-record/record-field/ui/hooks/useOpenFieldInputEditMode';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { type ReactNode, useContext } from 'react';

type RecordFieldListInputContextProviderProps = {
  children: ReactNode;
  instanceIdPrefix: string;
  shouldRemoveFocusOnClose: boolean;
};

export const RecordFieldListInputContextProvider = ({
  children,
  instanceIdPrefix,
  shouldRemoveFocusOnClose,
}: RecordFieldListInputContextProviderProps) => {
  const { recordId, fieldDefinition } = useContext(FieldContext);
  const { closeFieldInput } = useOpenFieldInputEditMode();

  const setRecordFieldListCellEditModePosition = useSetAtomComponentState(
    recordFieldListCellEditModePositionComponentState,
  );

  const handleClose = () => {
    setRecordFieldListCellEditModePosition(null);

    if (shouldRemoveFocusOnClose) {
      closeFieldInput({ fieldDefinition, recordId, prefix: instanceIdPrefix });
    }
  };

  return (
    <FieldInputEventContextProvider onClose={handleClose}>
      {children}
    </FieldInputEventContextProvider>
  );
};
