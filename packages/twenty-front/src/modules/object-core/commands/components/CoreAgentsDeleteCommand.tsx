import { useDeleteSelectedCoreAgents } from '@/object-core/agents/hooks/useDeleteSelectedCoreAgents';
import { getDeleteCoreAgentsConfirmationContent } from '@/object-core/agents/utils/getDeleteCoreAgentsConfirmationContent';
import { CoreObjectsDeleteCommand } from '@/object-core/commands/components/CoreObjectsDeleteCommand';
import { CORE_AGENTS_DELETE_COMMAND_ID } from '@/object-core/commands/constants/CoreAgentsDeleteCommandId';
import { CORE_AGENTS_DELETE_CONFIRMATION_DIALOG_ID } from '@/object-core/commands/constants/CoreAgentsDeleteConfirmationDialogId';

type CoreAgentsDeleteCommandProps = {
  label: string;
};

export const CoreAgentsDeleteCommand = ({
  label,
}: CoreAgentsDeleteCommandProps) => {
  const { deleteSelectedCoreAgents, selectedCoreAgentIds } =
    useDeleteSelectedCoreAgents();

  return (
    <CoreObjectsDeleteCommand
      commandId={CORE_AGENTS_DELETE_COMMAND_ID}
      dialogId={CORE_AGENTS_DELETE_CONFIRMATION_DIALOG_ID}
      label={label}
      confirmationContent={getDeleteCoreAgentsConfirmationContent(
        selectedCoreAgentIds.length,
      )}
      onConfirm={deleteSelectedCoreAgents}
    />
  );
};
