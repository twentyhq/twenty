import { IconTrash } from 'twenty-ui/icon';

import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { CORE_LOGIC_FUNCTION_DELETE_CURRENT_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionDeleteCurrentCommandId';
import { useCoreLogicFunctionsCommands } from '@/object-core/commands/hooks/useCoreLogicFunctionsCommands';
import { CORE_LOGIC_FUNCTION_DELETE_DIALOG_ID } from '@/object-core/logic-functions/constants/CoreLogicFunctionDeleteDialogId';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

export const CoreLogicFunctionPageCommands = () => {
  const { deleteCurrentCommandLabel, shouldDisplayDeleteCurrentCommand } =
    useCoreLogicFunctionsCommands();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { openDialog } = useDialog();

  if (!shouldDisplayDeleteCurrentCommand) {
    return null;
  }

  const handleDelete = () => {
    closeSidePanelMenu();
    openDialog(CORE_LOGIC_FUNCTION_DELETE_DIALOG_ID);
  };

  return (
    <SelectableListItem
      itemId={CORE_LOGIC_FUNCTION_DELETE_CURRENT_COMMAND_ID}
      onEnter={handleDelete}
    >
      <CommandMenuItem
        id={CORE_LOGIC_FUNCTION_DELETE_CURRENT_COMMAND_ID}
        label={deleteCurrentCommandLabel}
        Icon={IconTrash}
        onClick={handleDelete}
      />
    </SelectableListItem>
  );
};
