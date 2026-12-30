import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconFilter, IconTrash } from 'twenty-ui/icon';

import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { CoreAgentEditionCommands } from '@/object-core/commands/components/CoreAgentEditionCommands';
import { CoreAgentPageCommands } from '@/object-core/commands/components/CoreAgentPageCommands';
import { CoreAgentTestCommand } from '@/object-core/commands/components/CoreAgentTestCommand';
import { CoreAgentsDeleteCommand } from '@/object-core/commands/components/CoreAgentsDeleteCommand';
import { CoreAgentsIndexCommands } from '@/object-core/commands/components/CoreAgentsIndexCommands';
import { CoreAgentsSeeTurnsCommand } from '@/object-core/commands/components/CoreAgentsSeeTurnsCommand';
import { CoreLogicFunctionPageCommands } from '@/object-core/commands/components/CoreLogicFunctionPageCommands';
import { CoreLogicFunctionsIndexCommands } from '@/object-core/commands/components/CoreLogicFunctionsIndexCommands';
import { CoreWorkflowsDeleteConfirmationDialogCleanupEffect } from '@/object-core/commands/components/CoreWorkflowsDeleteConfirmationDialogCleanupEffect';
import { CORE_WORKFLOWS_DELETE_COMMAND_ID } from '@/object-core/commands/constants/CoreWorkflowsDeleteCommandId';
import { CORE_WORKFLOWS_DELETE_CONFIRMATION_DIALOG_ID } from '@/object-core/commands/constants/CoreWorkflowsDeleteConfirmationDialogId';
import { CORE_WORKFLOW_FILTERS_COMMAND_ID } from '@/object-core/commands/constants/CoreWorkflowFiltersCommandId';
import { useCoreAgentsSelectionCommands } from '@/object-core/commands/hooks/useCoreAgentsSelectionCommands';
import { useCoreAgentEditionCommands } from '@/object-core/commands/hooks/useCoreAgentEditionCommands';
import { useCoreObjectsCommands } from '@/object-core/commands/hooks/useCoreObjectsCommands';
import { useDeleteSelectedCoreWorkflows } from '@/object-core/workflows/hooks/useDeleteSelectedCoreWorkflows';
import { useOpenCoreWorkflowFiltersSidePanel } from '@/object-core/workflows/hooks/useOpenCoreWorkflowFiltersSidePanel';
import { getDeleteCoreWorkflowsConfirmationContent } from '@/object-core/workflows/utils/getDeleteCoreWorkflowsConfirmationContent';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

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
    seeTurnsCommandLabel: coreAgentsSeeTurnsCommandLabel,
    shouldDisplaySeeTurnsCommand: shouldDisplayCoreAgentsSeeTurnsCommand,
    deleteCommandLabel: coreAgentsDeleteCommandLabel,
    shouldDisplayDeleteCommand: shouldDisplayCoreAgentsDeleteCommand,
  } = useCoreAgentsSelectionCommands();

  const { openCoreWorkflowFiltersSidePanel } =
    useOpenCoreWorkflowFiltersSidePanel();

  const { deleteSelectedCoreWorkflows } = useDeleteSelectedCoreWorkflows();

  const navigate = useNavigateApp();

  const { closeSidePanelMenu } = useSidePanelMenu();

  const { openDialog } = useDialog();

  const openDeleteConfirmationDialog = () => {
    openDialog(CORE_WORKFLOWS_DELETE_CONFIRMATION_DIALOG_ID);
  };

  const handleConfirmDeleteSelectedCoreWorkflows = async () => {
    closeSidePanelMenu();

    const wereCoreWorkflowsDeleted = await deleteSelectedCoreWorkflows(
      selectedCoreWorkflowIds,
    );

    if (wereCoreWorkflowsDeleted && isOnCoreWorkflowShowPage) {
      navigate(AppPath.WorkflowIndexPage);
    }
  };

  const deleteConfirmationContent = getDeleteCoreWorkflowsConfirmationContent(
    selectedCoreWorkflowIds.length,
  );

  return (
    <>
      {section === 'THIS_OBJECT' && shouldDisplayCoreWorkflowFiltersCommand && (
        <SelectableListItem
          itemId={CORE_WORKFLOW_FILTERS_COMMAND_ID}
          onEnter={openCoreWorkflowFiltersSidePanel}
        >
          <CommandMenuItem
            id={CORE_WORKFLOW_FILTERS_COMMAND_ID}
            label={coreWorkflowFiltersCommandLabel}
            Icon={IconFilter}
            onClick={openCoreWorkflowFiltersSidePanel}
          />
        </SelectableListItem>
      )}
      {section === 'THIS_OBJECT' && <CoreAgentsIndexCommands />}
      {section === 'THIS_OBJECT' && <CoreLogicFunctionsIndexCommands />}
      {section === 'SELECTION' && <CoreLogicFunctionPageCommands />}
      {section === 'SELECTION' && shouldDisplayCoreWorkflowsDeleteCommand && (
        <>
          <SelectableListItem
            itemId={CORE_WORKFLOWS_DELETE_COMMAND_ID}
            onEnter={openDeleteConfirmationDialog}
          >
            <CommandMenuItem
              id={CORE_WORKFLOWS_DELETE_COMMAND_ID}
              label={coreWorkflowsDeleteCommandLabel}
              Icon={IconTrash}
              onClick={openDeleteConfirmationDialog}
            />
          </SelectableListItem>
          <ConfirmationDialog
            dialogId={CORE_WORKFLOWS_DELETE_CONFIRMATION_DIALOG_ID}
            title={deleteConfirmationContent.title}
            subtitle={deleteConfirmationContent.subtitle}
            confirmButtonText={deleteConfirmationContent.confirmButtonText}
            onConfirmClick={handleConfirmDeleteSelectedCoreWorkflows}
          />
          <CoreWorkflowsDeleteConfirmationDialogCleanupEffect />
        </>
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
