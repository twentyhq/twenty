import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useNavigate } from 'react-router-dom';
import { AppPath, SidePanelPages } from 'twenty-shared/types';
import { getAppPath, isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import {
  IconCancel,
  IconDeviceFloppy,
  IconFilter,
  IconPlayerPlay,
  IconPlus,
  IconShare,
  IconTerminal,
  IconTrash,
} from 'twenty-ui/icon';

import { getSelectedRecordsCountLabel } from '@/command-menu-item/utils/getSelectedRecordsCountLabel';
import { CoreAgentIcon } from '@/object-core/agents/components/CoreAgentIcon';
import { CORE_AGENT_DELETE_DIALOG_ID } from '@/object-core/agents/constants/CoreAgentDeleteDialogId';
import { CORE_AGENT_SHOW_PAGE_TABS } from '@/object-core/agents/constants/CoreAgentShowPageTabs';
import { useCanDeleteCoreAgent } from '@/object-core/agents/hooks/useCanDeleteCoreAgent';
import { useCanReadCoreAgentRuns } from '@/object-core/agents/hooks/useCanReadCoreAgentRuns';
import { useCanTestCoreAgent } from '@/object-core/agents/hooks/useCanTestCoreAgent';
import { useCoreAgentDirtyState } from '@/object-core/agents/hooks/useCoreAgentDirtyState';
import { useCreateCoreAgent } from '@/object-core/agents/hooks/useCreateCoreAgent';
import { useCurrentCoreAgent } from '@/object-core/agents/hooks/useCurrentCoreAgent';
import { useDeleteSelectedCoreAgents } from '@/object-core/agents/hooks/useDeleteSelectedCoreAgents';
import { useIsCoreAgentReadOnly } from '@/object-core/agents/hooks/useIsCoreAgentReadOnly';
import { useIsCoreAgentsIndexPage } from '@/object-core/agents/hooks/useIsCoreAgentsIndexPage';
import { useOpenCoreAgentTestSidePanel } from '@/object-core/agents/hooks/useOpenCoreAgentTestSidePanel';
import { useOpenShareAgentSidePanel } from '@/object-core/agents/hooks/useOpenShareAgentSidePanel';
import { getDeleteCoreAgentsConfirmationContent } from '@/object-core/agents/utils/getDeleteCoreAgentsConfirmationContent';
import { CORE_OBJECT_COMMAND_IDS } from '@/object-core/commands/constants/CoreObjectCommandIds';
import { type CoreObjectCommands } from '@/object-core/commands/types/CoreObjectCommands';
import { useOpenCoreObjectFiltersSidePanel } from '@/object-core/filters/hooks/useOpenCoreObjectFiltersSidePanel';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { type SidePanelGroupContext } from '@/side-panel/types/SidePanelGroupContext';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import {
  FeatureFlagKey,
  FindManyAgentsDocument,
} from '~/generated-metadata/graphql';

export const useCoreAgentsCommands = (): CoreObjectCommands => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const { openDialog } = useDialog();
  const { closeSidePanelMenu } = useSidePanelMenu();

  const isIndexPage = useIsCoreAgentsIndexPage();
  const currentAgent = useCurrentCoreAgent();
  const { deleteSelectedCoreAgents, selectedCoreAgentIds } =
    useDeleteSelectedCoreAgents();
  const selectedAgentIds = isIndexPage ? selectedCoreAgentIds : [];
  const hasSelection = isNonEmptyArray(selectedAgentIds);
  const onlySelectedAgentId =
    selectedAgentIds.length === 1 ? selectedAgentIds[0] : undefined;

  // the index already loaded its agents, and nothing is selected anywhere else
  const { data } = useQuery(FindManyAgentsDocument, {
    fetchPolicy: 'cache-only',
    skip: !hasSelection,
  });
  const selectedAgents = (data?.findManyAgents ?? []).filter(({ id }) =>
    selectedAgentIds.includes(id),
  );

  const targetAgentId = currentAgent?.id ?? onlySelectedAgentId;
  const canTestTargetAgent = useCanTestCoreAgent(
    currentAgent ?? selectedAgents.find(({ id }) => id === onlySelectedAgentId),
  );

  const isCurrentAgentReadOnly = useIsCoreAgentReadOnly(currentAgent);
  const { isDirty: isCurrentAgentDirty } = useCoreAgentDirtyState(currentAgent);
  const canDeleteCurrentAgent = useCanDeleteCoreAgent(currentAgent);
  const canReadAgentRuns = useCanReadCoreAgentRuns();
  const isMetadataSharingEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
  );

  const { createCoreAgent, canCreateCoreAgent } = useCreateCoreAgent();
  const { openCoreAgentTestSidePanel } = useOpenCoreAgentTestSidePanel();
  const { openShareAgentSidePanel } = useOpenShareAgentSidePanel();
  const { openCoreObjectFiltersSidePanel } = useOpenCoreObjectFiltersSidePanel(
    SidePanelPages.AgentCoreFilters,
  );

  const getSelectionSectionContext = (): SidePanelGroupContext | undefined => {
    if (isDefined(currentAgent)) {
      return {
        icon: (
          <CoreAgentIcon
            agentId={currentAgent.id}
            avatarColor={currentAgent.avatarColor}
            avatarShape={currentAgent.avatarShape}
            avatarFace={currentAgent.avatarFace}
            size={16}
          />
        ),
        label: isNonEmptyString(currentAgent.label)
          ? currentAgent.label
          : t`Untitled`,
      };
    }

    return hasSelection
      ? {
          label: getSelectedRecordsCountLabel({
            objectMetadataItem: {
              labelSingular: t`Agent`,
              labelPlural: t`Agents`,
            },
            numberOfSelectedRecords: selectedAgentIds.length,
          }),
        }
      : undefined;
  };

  return {
    objectCommands: [
      {
        type: 'action',
        id: CORE_OBJECT_COMMAND_IDS.AGENTS_CREATE,
        label: t`Create Agent`,
        Icon: IconPlus,
        isAvailable: isIndexPage && !hasSelection && canCreateCoreAgent,
        onClick: () => {
          closeSidePanelMenu();
          void createCoreAgent();
        },
      },
      {
        type: 'action',
        id: CORE_OBJECT_COMMAND_IDS.AGENTS_FILTERS,
        label: t`Filter agents`,
        Icon: IconFilter,
        isAvailable: isIndexPage,
        onClick: openCoreObjectFiltersSidePanel,
      },
    ],
    selectionCommands: [
      ...(isDefined(currentAgent)
        ? [
            {
              type: 'agentEdition' as const,
              id: CORE_OBJECT_COMMAND_IDS.AGENT_SAVE,
              label: t`Save Agent`,
              Icon: IconDeviceFloppy,
              isAvailable: !isCurrentAgentReadOnly && isCurrentAgentDirty,
              agent: currentAgent,
              edition: 'save' as const,
            },
            {
              type: 'agentEdition' as const,
              id: CORE_OBJECT_COMMAND_IDS.AGENT_CANCEL_EDITION,
              label: t`Cancel Edition`,
              Icon: IconCancel,
              isAvailable: !isCurrentAgentReadOnly && isCurrentAgentDirty,
              agent: currentAgent,
              edition: 'discard' as const,
            },
          ]
        : []),
      ...(isDefined(targetAgentId)
        ? [
            {
              type: 'action' as const,
              id: CORE_OBJECT_COMMAND_IDS.AGENT_TEST,
              label: t`Test Agent`,
              Icon: IconPlayerPlay,
              isAvailable: canTestTargetAgent,
              onClick: () => openCoreAgentTestSidePanel(targetAgentId),
            },
            {
              type: 'action' as const,
              id: CORE_OBJECT_COMMAND_IDS.AGENT_SHARE,
              label: t`Share Agent`,
              Icon: IconShare,
              isAvailable: isMetadataSharingEnabled,
              onClick: () => openShareAgentSidePanel(targetAgentId),
            },
          ]
        : []),
      ...(isDefined(onlySelectedAgentId)
        ? [
            {
              type: 'action' as const,
              id: CORE_OBJECT_COMMAND_IDS.AGENTS_SEE_TURNS,
              label: t`See Turns`,
              Icon: IconTerminal,
              isAvailable: canReadAgentRuns,
              onClick: () => {
                closeSidePanelMenu();
                navigate({
                  pathname: getAppPath(AppPath.AgentShowPage, {
                    agentId: onlySelectedAgentId,
                  }),
                  hash: `#${CORE_AGENT_SHOW_PAGE_TABS.TAB_IDS.TURNS}`,
                });
              },
            },
          ]
        : []),
      {
        type: 'action',
        id: CORE_OBJECT_COMMAND_IDS.AGENT_DELETE_CURRENT,
        label: t`Delete Agent`,
        Icon: IconTrash,
        isAvailable: canDeleteCurrentAgent,
        onClick: () => {
          closeSidePanelMenu();
          openDialog(CORE_AGENT_DELETE_DIALOG_ID);
        },
      },
      {
        type: 'confirmation',
        id: CORE_OBJECT_COMMAND_IDS.AGENTS_DELETE,
        label:
          selectedAgentIds.length === 1 ? t`Delete Agent` : t`Delete Agents`,
        Icon: IconTrash,
        isAvailable:
          isNonEmptyArray(selectedAgents) &&
          selectedAgents.every(
            ({ callerPermissions }) => callerPermissions.canDelete,
          ),
        confirmation: {
          ...getDeleteCoreAgentsConfirmationContent(selectedAgentIds.length),
          onConfirm: deleteSelectedCoreAgents,
        },
      },
    ],
    objectSectionContext: isIndexPage
      ? { icon: <CoreAgentIcon size={16} />, label: t`Agents` }
      : undefined,
    selectionSectionContext: getSelectionSectionContext(),
  };
};
