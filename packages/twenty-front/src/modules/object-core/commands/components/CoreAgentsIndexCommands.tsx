import { SidePanelPages } from 'twenty-shared/types';
import { IconFilter, IconPlus } from 'twenty-ui/icon';

import { CoreObjectCommand } from '@/object-core/commands/components/CoreObjectCommand';
import { useCreateCoreAgent } from '@/object-core/agents/hooks/useCreateCoreAgent';
import { useOpenCoreObjectFiltersSidePanel } from '@/object-core/filters/hooks/useOpenCoreObjectFiltersSidePanel';
import { CORE_AGENTS_CREATE_COMMAND_ID } from '@/object-core/commands/constants/CoreAgentsCreateCommandId';
import { CORE_AGENTS_FILTERS_COMMAND_ID } from '@/object-core/commands/constants/CoreAgentsFiltersCommandId';
import { useCoreAgentsIndexCommands } from '@/object-core/commands/hooks/useCoreAgentsIndexCommands';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

export const CoreAgentsIndexCommands = () => {
  const {
    createCommandLabel,
    shouldDisplayCreateCommand,
    filtersCommandLabel,
    shouldDisplayFiltersCommand,
  } = useCoreAgentsIndexCommands();
  const { createCoreAgent } = useCreateCoreAgent();
  const { openCoreObjectFiltersSidePanel } = useOpenCoreObjectFiltersSidePanel(
    SidePanelPages.AgentCoreFilters,
  );
  const { closeSidePanelMenu } = useSidePanelMenu();

  const handleCreate = () => {
    closeSidePanelMenu();
    void createCoreAgent();
  };

  return (
    <>
      {shouldDisplayCreateCommand && (
        <CoreObjectCommand
          id={CORE_AGENTS_CREATE_COMMAND_ID}
          label={createCommandLabel}
          Icon={IconPlus}
          onClick={handleCreate}
        />
      )}
      {shouldDisplayFiltersCommand && (
        <CoreObjectCommand
          id={CORE_AGENTS_FILTERS_COMMAND_ID}
          label={filtersCommandLabel}
          Icon={IconFilter}
          onClick={openCoreObjectFiltersSidePanel}
        />
      )}
    </>
  );
};
