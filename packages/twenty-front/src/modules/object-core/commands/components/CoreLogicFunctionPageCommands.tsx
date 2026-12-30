import { isDefined } from 'twenty-shared/utils';
import { IconTrash } from 'twenty-ui/icon';

import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { CoreLogicFunctionTestCommand } from '@/object-core/commands/components/CoreLogicFunctionTestCommand';
import { CORE_LOGIC_FUNCTION_DELETE_CURRENT_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionDeleteCurrentCommandId';
import { useCoreLogicFunctionsCommands } from '@/object-core/commands/hooks/useCoreLogicFunctionsCommands';
import { CORE_LOGIC_FUNCTION_DELETE_DIALOG_ID } from '@/object-core/logic-functions/constants/CoreLogicFunctionDeleteDialogId';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

export const CoreLogicFunctionPageCommands = () => {
  const {
    currentCoreLogicFunction,
    testCommandLabel,
    shouldDisplayTestCommand,
    deleteCurrentCommandLabel,
    shouldDisplayDeleteCurrentCommand,
  } = useCoreLogicFunctionsCommands();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { openDialog } = useDialog();

  const handleDelete = () => {
    closeSidePanelMenu();
    openDialog(CORE_LOGIC_FUNCTION_DELETE_DIALOG_ID);
  };

  return (
    <>
      {shouldDisplayTestCommand && isDefined(currentCoreLogicFunction) && (
        <CoreLogicFunctionTestCommand
          logicFunctionId={currentCoreLogicFunction.id}
          label={testCommandLabel}
        />
      )}
      {shouldDisplayDeleteCurrentCommand && (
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
      )}
    </>
  );
};
