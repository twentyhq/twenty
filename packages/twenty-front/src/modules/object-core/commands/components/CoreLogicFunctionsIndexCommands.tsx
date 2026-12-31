import { SidePanelPages } from 'twenty-shared/types';
import { IconFilter, IconPlus } from 'twenty-ui/icon';

import { CoreObjectCommand } from '@/object-core/commands/components/CoreObjectCommand';
import { useCreateCoreLogicFunction } from '@/object-core/logic-functions/hooks/useCreateCoreLogicFunction';
import { useOpenCoreObjectFiltersSidePanel } from '@/object-core/filters/hooks/useOpenCoreObjectFiltersSidePanel';
import { CORE_LOGIC_FUNCTIONS_CREATE_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionsCreateCommandId';
import { CORE_LOGIC_FUNCTIONS_FILTERS_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionsFiltersCommandId';
import { useCoreLogicFunctionsCommands } from '@/object-core/commands/hooks/useCoreLogicFunctionsCommands';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

export const CoreLogicFunctionsIndexCommands = () => {
  const {
    createCommandLabel,
    shouldDisplayCreateCommand,
    filtersCommandLabel,
    shouldDisplayFiltersCommand,
  } = useCoreLogicFunctionsCommands();
  const { createCoreLogicFunction } = useCreateCoreLogicFunction();
  const { openCoreObjectFiltersSidePanel } = useOpenCoreObjectFiltersSidePanel(
    SidePanelPages.LogicFunctionCoreFilters,
  );
  const { closeSidePanelMenu } = useSidePanelMenu();

  const handleCreate = () => {
    closeSidePanelMenu();
    void createCoreLogicFunction();
  };

  return (
    <>
      {shouldDisplayCreateCommand && (
        <CoreObjectCommand
          id={CORE_LOGIC_FUNCTIONS_CREATE_COMMAND_ID}
          label={createCommandLabel}
          Icon={IconPlus}
          onClick={handleCreate}
        />
      )}
      {shouldDisplayFiltersCommand && (
        <CoreObjectCommand
          id={CORE_LOGIC_FUNCTIONS_FILTERS_COMMAND_ID}
          label={filtersCommandLabel}
          Icon={IconFilter}
          onClick={openCoreObjectFiltersSidePanel}
        />
      )}
    </>
  );
};
