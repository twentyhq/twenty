import { IconPlus } from 'twenty-ui/icon';

import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { CORE_LOGIC_FUNCTIONS_CREATE_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionsCreateCommandId';
import { useCoreLogicFunctionsCommands } from '@/object-core/commands/hooks/useCoreLogicFunctionsCommands';
import { useCreateCoreLogicFunction } from '@/object-core/logic-functions/hooks/useCreateCoreLogicFunction';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

export const CoreLogicFunctionsIndexCommands = () => {
  const { createCommandLabel, shouldDisplayCreateCommand } =
    useCoreLogicFunctionsCommands();
  const { createCoreLogicFunction } = useCreateCoreLogicFunction();
  const { closeSidePanelMenu } = useSidePanelMenu();

  if (!shouldDisplayCreateCommand) {
    return null;
  }

  const handleCreate = () => {
    closeSidePanelMenu();
    void createCoreLogicFunction();
  };

  return (
    <SelectableListItem
      itemId={CORE_LOGIC_FUNCTIONS_CREATE_COMMAND_ID}
      onEnter={handleCreate}
    >
      <CommandMenuItem
        id={CORE_LOGIC_FUNCTIONS_CREATE_COMMAND_ID}
        label={createCommandLabel}
        Icon={IconPlus}
        onClick={handleCreate}
      />
    </SelectableListItem>
  );
};
