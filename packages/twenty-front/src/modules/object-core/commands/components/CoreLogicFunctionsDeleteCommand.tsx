import { useDeleteSelectedCoreLogicFunctions } from '@/object-core/logic-functions/hooks/useDeleteSelectedCoreLogicFunctions';
import { getDeleteCoreLogicFunctionsConfirmationContent } from '@/object-core/logic-functions/utils/getDeleteCoreLogicFunctionsConfirmationContent';
import { CoreObjectsDeleteCommand } from '@/object-core/commands/components/CoreObjectsDeleteCommand';
import { CORE_LOGIC_FUNCTIONS_DELETE_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionsDeleteCommandId';
import { CORE_LOGIC_FUNCTIONS_DELETE_CONFIRMATION_DIALOG_ID } from '@/object-core/commands/constants/CoreLogicFunctionsDeleteConfirmationDialogId';

type CoreLogicFunctionsDeleteCommandProps = {
  label: string;
};

export const CoreLogicFunctionsDeleteCommand = ({
  label,
}: CoreLogicFunctionsDeleteCommandProps) => {
  const { deleteSelectedCoreLogicFunctions, selectedCoreLogicFunctionIds } =
    useDeleteSelectedCoreLogicFunctions();

  return (
    <CoreObjectsDeleteCommand
      commandId={CORE_LOGIC_FUNCTIONS_DELETE_COMMAND_ID}
      dialogId={CORE_LOGIC_FUNCTIONS_DELETE_CONFIRMATION_DIALOG_ID}
      label={label}
      confirmationContent={getDeleteCoreLogicFunctionsConfirmationContent(
        selectedCoreLogicFunctionIds.length,
      )}
      onConfirm={deleteSelectedCoreLogicFunctions}
    />
  );
};
