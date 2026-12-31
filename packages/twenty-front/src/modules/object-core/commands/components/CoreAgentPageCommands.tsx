import { isDefined } from 'twenty-shared/utils';
import { IconTrash } from 'twenty-ui/icon';

import { CoreObjectCommand } from '@/object-core/commands/components/CoreObjectCommand';
import { CORE_AGENT_DELETE_DIALOG_ID } from '@/object-core/agents/constants/CoreAgentDeleteDialogId';
import { CoreAgentShareCommand } from '@/object-core/commands/components/CoreAgentShareCommand';
import { CoreAgentTestCommand } from '@/object-core/commands/components/CoreAgentTestCommand';
import { CORE_AGENT_DELETE_CURRENT_COMMAND_ID } from '@/object-core/commands/constants/CoreAgentDeleteCurrentCommandId';
import { useCoreAgentPageCommands } from '@/object-core/commands/hooks/useCoreAgentPageCommands';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';

export const CoreAgentPageCommands = () => {
  const {
    currentCoreAgent,
    testCommandLabel,
    shouldDisplayTestCommand,
    shareCommandLabel,
    shouldDisplayShareCommand,
    deleteCurrentCommandLabel,
    shouldDisplayDeleteCurrentCommand,
  } = useCoreAgentPageCommands();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { openDialog } = useDialog();

  const handleDelete = () => {
    closeSidePanelMenu();
    openDialog(CORE_AGENT_DELETE_DIALOG_ID);
  };

  return (
    <>
      {shouldDisplayTestCommand && isDefined(currentCoreAgent) && (
        <CoreAgentTestCommand
          agentId={currentCoreAgent.id}
          label={testCommandLabel}
        />
      )}
      {shouldDisplayShareCommand && isDefined(currentCoreAgent) && (
        <CoreAgentShareCommand
          agentId={currentCoreAgent.id}
          label={shareCommandLabel}
        />
      )}
      {shouldDisplayDeleteCurrentCommand && (
        <CoreObjectCommand
          id={CORE_AGENT_DELETE_CURRENT_COMMAND_ID}
          label={deleteCurrentCommandLabel}
          Icon={IconTrash}
          onClick={handleDelete}
        />
      )}
    </>
  );
};
