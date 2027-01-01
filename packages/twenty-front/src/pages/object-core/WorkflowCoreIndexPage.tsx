import { CoreObjectIndexContent } from '@/object-core/components/CoreObjectIndexContent';
import { CORE_WORKFLOW_FILTERS } from '@/object-core/workflows/constants/CoreWorkflowFilters';
import { IconSettingsAutomation } from 'twenty-ui/icon';

import { CommandMenuContextProvider } from '@/command-menu-item/contexts/CommandMenuContextProvider';
import { getCommandMenuIdFromRecordIndexId } from '@/command-menu-item/utils/getCommandMenuIdFromRecordIndexId';
import { CommandMenuComponentInstanceContext } from '@/command-menu/states/contexts/CommandMenuComponentInstanceContext';
import { PinnedCommandMenuItemButtons } from '@/command-menu-item/display/components/PinnedCommandMenuItemButtons';
import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { useCoreObjectsSelection } from '@/object-core/hooks/useCoreObjectsSelection';
import { useListenToCoreWorkflowEvents } from '@/object-core/workflows/hooks/useListenToCoreWorkflowEvents';
import { useListenToCoreWorkflowRunEvents } from '@/object-core/workflows/hooks/useListenToCoreWorkflowRunEvents';
import { useCreateCoreWorkflow } from '@/object-core/workflows/hooks/useCreateCoreWorkflow';
import { coreWorkflowsFilterSettingsState } from '@/object-core/workflows/states/coreWorkflowsFilterSettingsState';
import { coreWorkflowsSelectionState } from '@/object-core/workflows/states/coreWorkflowsSelectionState';
import { CoreWorkflowsSelectionToContextStoreEffect } from '@/object-core/workflows/components/CoreWorkflowsSelectionToContextStoreEffect';
import { WORKFLOW_CORE_TABLE_COLUMNS } from '@/object-core/workflows/constants/WorkflowCoreTableColumns';
import {
  CORE_WORKFLOWS_TABLE_ID,
  useCoreWorkflows,
} from '@/object-core/workflows/hooks/useCoreWorkflows';
import { getCoreWorkflowLink } from '@/object-core/workflows/utils/getCoreWorkflowLink';
import { buildCoreWorkflowTableRows } from '@/object-core/workflows/utils/buildCoreWorkflowTableRows';
import { CoreObjectPermissionGate } from '@/object-core/components/CoreObjectPermissionGate';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { ColoredIcon } from '@/ui/icon/components/ColoredIcon';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { useLingui } from '@lingui/react/macro';

const WorkflowCoreIndexContent = () => {
  const { t } = useLingui();
  const tableId = useWorkspaceSurfaceScopedComponentInstanceId(
    CORE_WORKFLOWS_TABLE_ID,
  );

  const {
    coreWorkflows,
    runSummaryByCoreWorkflowId,
    hasNextPage,
    loading,
    isInitialLoading,
    error,
    fetchNextPage,
    refetchLoadedCoreWorkflows,
  } = useCoreWorkflows({ tableId });

  const { createCoreWorkflow, canCreateCoreWorkflow, isCreatingCoreWorkflow } =
    useCreateCoreWorkflow();

  const selection = useCoreObjectsSelection({
    items: coreWorkflows,
    selectionState: coreWorkflowsSelectionState,
    filterSettingsState: coreWorkflowsFilterSettingsState,
  });

  useListenToCoreWorkflowEvents({ refetch: refetchLoadedCoreWorkflows });
  useListenToCoreWorkflowRunEvents({
    coreWorkflowIds: coreWorkflows.map(({ id }) => id),
    queryId: `core-workflows-run-events-${tableId}`,
    onRunsChanged: refetchLoadedCoreWorkflows,
  });

  const coreWorkflowTableRows = buildCoreWorkflowTableRows({
    coreWorkflows,
    runSummaryByCoreWorkflowId,
  });

  return (
    <CoreObjectIndexContent
      tableId={tableId}
      labelPlural={t`Workflows`}
      icon={<ColoredIcon Icon={IconSettingsAutomation} color="gray" />}
      commands={
        <CommandMenuComponentInstanceContext.Provider
          value={{
            instanceId: getCommandMenuIdFromRecordIndexId(tableId),
          }}
        >
          <CommandMenuContextProvider
            displayType="button"
            containerType={CommandMenuItemContainerType.IndexPageHeader}
          >
            <PinnedCommandMenuItemButtons />
          </CommandMenuContextProvider>
        </CommandMenuComponentInstanceContext.Provider>
      }
      columns={WORKFLOW_CORE_TABLE_COLUMNS}
      items={coreWorkflowTableRows}
      getItemLink={getCoreWorkflowLink}
      selection={selection}
      filters={CORE_WORKFLOW_FILTERS}
      emptyState={{
        title: t`Add your first Workflow`,
        subTitle: t`Create a Workflow to automate your work.`,
        buttonTitle: t`Add a Workflow`,
      }}
      noMatchState={{
        title: t`No Workflows found`,
        subTitle: t`No Workflows match your filters. Try removing some of them.`,
      }}
      creation={
        canCreateCoreWorkflow
          ? {
              label: t`New Workflow`,
              onCreate: createCoreWorkflow,
              isCreating: isCreatingCoreWorkflow,
            }
          : undefined
      }
      isInitialLoading={isInitialLoading}
      error={error}
      hasNextPage={hasNextPage}
      isFetchingNextPage={loading}
      onFetchNextPage={fetchNextPage}
    >
      <CoreWorkflowsSelectionToContextStoreEffect
        selectedCoreWorkflows={selection.selectedItems}
      />
    </CoreObjectIndexContent>
  );
};

export const WorkflowCoreIndexPage = () => (
  <CoreObjectPermissionGate permissionFlag={PermissionFlagType.WORKFLOW_READ}>
    <WorkflowCoreIndexContent />
  </CoreObjectPermissionGate>
);
