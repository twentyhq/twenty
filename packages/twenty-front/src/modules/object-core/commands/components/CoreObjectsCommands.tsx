import { AppPath, SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconFilter } from 'twenty-ui/icon';

import { CoreObjectCommand } from '@/object-core/commands/components/CoreObjectCommand';
import { CoreAgentEditionCommands } from '@/object-core/commands/components/CoreAgentEditionCommands';
import { CoreAgentPageCommands } from '@/object-core/commands/components/CoreAgentPageCommands';
import { CoreAgentShareCommand } from '@/object-core/commands/components/CoreAgentShareCommand';
import { CoreAgentTestCommand } from '@/object-core/commands/components/CoreAgentTestCommand';
import { CoreAgentsDeleteCommand } from '@/object-core/commands/components/CoreAgentsDeleteCommand';
import { CoreAgentsIndexCommands } from '@/object-core/commands/components/CoreAgentsIndexCommands';
import { CoreAgentsSeeTurnsCommand } from '@/object-core/commands/components/CoreAgentsSeeTurnsCommand';
import { CoreLogicFunctionPageCommands } from '@/object-core/commands/components/CoreLogicFunctionPageCommands';
import { CoreLogicFunctionsIndexCommands } from '@/object-core/commands/components/CoreLogicFunctionsIndexCommands';
import { CoreObjectsDeleteCommand } from '@/object-core/commands/components/CoreObjectsDeleteCommand';
import { CoreLogicFunctionsSelectionCommands } from '@/object-core/commands/components/CoreLogicFunctionsSelectionCommands';
import { CoreWebhooksIndexCommands } from '@/object-core/commands/components/CoreWebhooksIndexCommands';
import { CoreWebhooksSelectionCommands } from '@/object-core/commands/components/CoreWebhooksSelectionCommands';
import { CORE_WORKFLOWS_DELETE_COMMAND_ID } from '@/object-core/commands/constants/CoreWorkflowsDeleteCommandId';
import { CORE_WORKFLOWS_DELETE_CONFIRMATION_DIALOG_ID } from '@/object-core/commands/constants/CoreWorkflowsDeleteConfirmationDialogId';
import { CORE_WORKFLOW_FILTERS_COMMAND_ID } from '@/object-core/commands/constants/CoreWorkflowFiltersCommandId';
import { useCoreAgentsSelectionCommands } from '@/object-core/commands/hooks/useCoreAgentsSelectionCommands';
import { useCoreAgentEditionCommands } from '@/object-core/commands/hooks/useCoreAgentEditionCommands';
import { useCoreObjectsCommands } from '@/object-core/commands/hooks/useCoreObjectsCommands';
import { useDeleteSelectedCoreWorkflows } from '@/object-core/workflows/hooks/useDeleteSelectedCoreWorkflows';
import { useOpenCoreObjectFiltersSidePanel } from '@/object-core/filters/hooks/useOpenCoreObjectFiltersSidePanel';
import { getDeleteCoreWorkflowsConfirmationContent } from '@/object-core/workflows/utils/getDeleteCoreWorkflowsConfirmationContent';
import { useNavigateApp } from '~/hooks/useNavigateApp';

type CoreObjectsCommandsProps = {
  section: 'THIS_OBJECT' | 'SELECTION';
};

export const CoreObjectsCommands = ({ section }: CoreObjectsCommandsProps) => {
  const {
    currentCoreAgent,
    saveCommandLabel,
    shouldDisplaySaveCommand,
    cancelEditionCommandLabel,
    shouldDisplayCancelEditionCommand,
  } = useCoreAgentEditionCommands();

  const {
    coreWorkflowFiltersCommandLabel,
    shouldDisplayCoreWorkflowFiltersCommand,
    coreWorkflowsDeleteCommandLabel,
    shouldDisplayCoreWorkflowsDeleteCommand,
    selectedCoreWorkflowIds,
    isOnCoreWorkflowShowPage,
  } = useCoreObjectsCommands();

  const {
    selectedCoreAgentIds,
    testCommandLabel: coreAgentsTestCommandLabel,
    shouldDisplayTestCommand: shouldDisplayCoreAgentsTestCommand,
    shareCommandLabel: coreAgentsShareCommandLabel,
    shouldDisplayShareCommand: shouldDisplayCoreAgentsShareCommand,
    seeTurnsCommandLabel: coreAgentsSeeTurnsCommandLabel,
    shouldDisplaySeeTurnsCommand: shouldDisplayCoreAgentsSeeTurnsCommand,
    deleteCommandLabel: coreAgentsDeleteCommandLabel,
    shouldDisplayDeleteCommand: shouldDisplayCoreAgentsDeleteCommand,
  } = useCoreAgentsSelectionCommands();

  const { openCoreObjectFiltersSidePanel } = useOpenCoreObjectFiltersSidePanel(
    SidePanelPages.WorkflowCoreFilters,
  );

  const { deleteSelectedCoreWorkflows } = useDeleteSelectedCoreWorkflows();

  const navigate = useNavigateApp();

  const handleConfirmDeleteSelectedCoreWorkflows = async () => {
    const wereCoreWorkflowsDeleted = await deleteSelectedCoreWorkflows(
      selectedCoreWorkflowIds,
    );

    if (wereCoreWorkflowsDeleted && isOnCoreWorkflowShowPage) {
      navigate(AppPath.WorkflowIndexPage);
    }
  };

  const coreWorkflowsDeleteConfirmation =
    getDeleteCoreWorkflowsConfirmationContent(selectedCoreWorkflowIds.length);

  return (
    <>
      {section === 'THIS_OBJECT' && shouldDisplayCoreWorkflowFiltersCommand && (
        <CoreObjectCommand
          id={CORE_WORKFLOW_FILTERS_COMMAND_ID}
          label={coreWorkflowFiltersCommandLabel}
          Icon={IconFilter}
          onClick={openCoreObjectFiltersSidePanel}
        />
      )}
      {section === 'THIS_OBJECT' && <CoreAgentsIndexCommands />}
      {section === 'THIS_OBJECT' && <CoreLogicFunctionsIndexCommands />}
      {section === 'THIS_OBJECT' && <CoreWebhooksIndexCommands />}
      {section === 'SELECTION' && <CoreLogicFunctionPageCommands />}
      {section === 'SELECTION' && <CoreLogicFunctionsSelectionCommands />}
      {section === 'SELECTION' && <CoreWebhooksSelectionCommands />}
      {section === 'SELECTION' && shouldDisplayCoreWorkflowsDeleteCommand && (
        <CoreObjectsDeleteCommand
          commandId={CORE_WORKFLOWS_DELETE_COMMAND_ID}
          dialogId={CORE_WORKFLOWS_DELETE_CONFIRMATION_DIALOG_ID}
          label={coreWorkflowsDeleteCommandLabel}
          title={coreWorkflowsDeleteConfirmation.title}
          subtitle={coreWorkflowsDeleteConfirmation.subtitle}
          confirmButtonText={coreWorkflowsDeleteConfirmation.confirmButtonText}
          onConfirm={handleConfirmDeleteSelectedCoreWorkflows}
        />
      )}
      {section === 'SELECTION' && isDefined(currentCoreAgent) && (
        <>
          <CoreAgentEditionCommands
            agent={currentCoreAgent}
            saveCommandLabel={saveCommandLabel}
            shouldDisplaySaveCommand={shouldDisplaySaveCommand}
            cancelEditionCommandLabel={cancelEditionCommandLabel}
            shouldDisplayCancelEditionCommand={
              shouldDisplayCancelEditionCommand
            }
          />
          <CoreAgentPageCommands />
        </>
      )}
      {section === 'SELECTION' && shouldDisplayCoreAgentsTestCommand && (
        <CoreAgentTestCommand
          agentId={selectedCoreAgentIds[0]}
          label={coreAgentsTestCommandLabel}
        />
      )}
      {section === 'SELECTION' && shouldDisplayCoreAgentsShareCommand && (
        <CoreAgentShareCommand
          agentId={selectedCoreAgentIds[0]}
          label={coreAgentsShareCommandLabel}
        />
      )}
      {section === 'SELECTION' && shouldDisplayCoreAgentsSeeTurnsCommand && (
        <CoreAgentsSeeTurnsCommand
          agentId={selectedCoreAgentIds[0]}
          label={coreAgentsSeeTurnsCommandLabel}
        />
      )}
      {section === 'SELECTION' && shouldDisplayCoreAgentsDeleteCommand && (
        <CoreAgentsDeleteCommand label={coreAgentsDeleteCommandLabel} />
      )}
    </>
  );
};
