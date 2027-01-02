import { useLingui } from '@lingui/react/macro';

import { CoreAgentIcon } from '@/object-core/agents/components/CoreAgentIcon';
import { CORE_AGENT_FILTERS } from '@/object-core/agents/constants/CoreAgentFilters';
import { CORE_AGENT_TABLE_COLUMNS } from '@/object-core/agents/constants/CoreAgentTableColumns';
import {
  CORE_AGENTS_TABLE_ID,
  useCoreAgents,
} from '@/object-core/agents/hooks/useCoreAgents';
import { useCreateCoreAgent } from '@/object-core/agents/hooks/useCreateCoreAgent';
import { useListenToCoreAgentEvents } from '@/object-core/agents/hooks/useListenToCoreAgentEvents';
import { coreAgentsFilterSettingsState } from '@/object-core/agents/states/coreAgentsFilterSettingsState';
import { coreAgentsSelectionState } from '@/object-core/agents/states/coreAgentsSelectionState';
import { getCoreAgentLink } from '@/object-core/agents/utils/getCoreAgentLink';
import { CORE_OBJECT_COMMAND_IDS } from '@/object-core/commands/constants/CoreObjectCommandIds';
import { CoreObjectIndexCommands } from '@/object-core/components/CoreObjectIndexCommands';
import { CoreObjectIndexContent } from '@/object-core/components/CoreObjectIndexContent';
import { CoreObjectPermissionGate } from '@/object-core/components/CoreObjectPermissionGate';
import { useCoreObjectsSelection } from '@/object-core/hooks/useCoreObjectsSelection';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { PermissionFlagType } from '~/generated-metadata/graphql';

const AgentCoreIndexContent = () => {
  const { t } = useLingui();
  const tableId =
    useWorkspaceSurfaceScopedComponentInstanceId(CORE_AGENTS_TABLE_ID);

  const { coreAgents, refetchCoreAgents, isInitialLoading, error } =
    useCoreAgents({ tableId });

  useListenToCoreAgentEvents({ refetch: refetchCoreAgents });

  const { createCoreAgent, canCreateCoreAgent, isCreatingCoreAgent } =
    useCreateCoreAgent();

  const selection = useCoreObjectsSelection({
    items: coreAgents,
    selectionState: coreAgentsSelectionState,
    filterSettingsState: coreAgentsFilterSettingsState,
  });

  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();

  return (
    <CoreObjectIndexContent
      tableId={tableId}
      labelPlural={t`Agents`}
      icon={<CoreAgentIcon size={16} />}
      commands={
        <CoreObjectIndexCommands
          tableId={tableId}
          createCommandId={CORE_OBJECT_COMMAND_IDS.AGENTS_CREATE}
          createCommandLabel={t`Create Agent`}
          isCreateCommandVisible={
            canCreateCoreAgent && selection.selectedRowCount === 0
          }
          onCreate={createCoreAgent}
          isCreating={isCreatingCoreAgent}
        />
      }
      columns={CORE_AGENT_TABLE_COLUMNS}
      items={coreAgents}
      getItemLink={({ id }) => getCoreAgentLink(id)}
      selection={selection}
      isItemSelectable={getIsMetadataItemCustom}
      filters={CORE_AGENT_FILTERS}
      emptyState={{
        title: t`Add your first Agent`,
        subTitle: t`Create an Agent to automate your work.`,
        buttonTitle: t`Add an Agent`,
      }}
      noMatchState={{
        title: t`No Agents found`,
        subTitle: t`No Agents match your filters. Try removing some of them.`,
      }}
      creation={
        canCreateCoreAgent
          ? {
              label: t`New Agent`,
              onCreate: createCoreAgent,
              isCreating: isCreatingCoreAgent,
            }
          : undefined
      }
      isInitialLoading={isInitialLoading}
      error={error}
    />
  );
};

export const AgentCoreIndexPage = () => (
  <CoreObjectPermissionGate permissionFlag={PermissionFlagType.AGENT_READ}>
    <AgentCoreIndexContent />
  </CoreObjectPermissionGate>
);
