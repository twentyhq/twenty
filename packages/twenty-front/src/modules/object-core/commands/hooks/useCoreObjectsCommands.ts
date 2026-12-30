import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { ContextStorePageType } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { getSelectedRecordsCountLabel } from '@/command-menu-item/utils/getSelectedRecordsCountLabel';
import { useCoreAgentEditionCommands } from '@/object-core/commands/hooks/useCoreAgentEditionCommands';
import { useCoreAgentPageCommands } from '@/object-core/commands/hooks/useCoreAgentPageCommands';
import { useCoreAgentSectionContexts } from '@/object-core/commands/hooks/useCoreAgentSectionContexts';
import { useCoreAgentsIndexCommands } from '@/object-core/commands/hooks/useCoreAgentsIndexCommands';
import { useCoreAgentsSelectionCommands } from '@/object-core/commands/hooks/useCoreAgentsSelectionCommands';
import { useCoreLogicFunctionsSelectionCommands } from '@/object-core/commands/hooks/useCoreLogicFunctionsSelectionCommands';
import { useSelectedCoreObjectIds } from '@/object-core/hooks/useSelectedCoreObjectIds';
import { useCoreLogicFunctionsCommands } from '@/object-core/commands/hooks/useCoreLogicFunctionsCommands';
import { useCoreWebhooksCommands } from '@/object-core/commands/hooks/useCoreWebhooksCommands';
import { CORE_WORKFLOWS_DELETE_COMMAND_ID } from '@/object-core/commands/constants/CoreWorkflowsDeleteCommandId';
import { CORE_WORKFLOW_FILTERS_COMMAND_ID } from '@/object-core/commands/constants/CoreWorkflowFiltersCommandId';
import { isMatchingSidePanelSearch } from '@/object-core/commands/utils/isMatchingSidePanelSearch';
import { coreWorkflowsFilterSettingsState } from '@/object-core/workflows/states/coreWorkflowsFilterSettingsState';
import { coreWorkflowsSelectionState } from '@/object-core/workflows/states/coreWorkflowsSelectionState';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';

import { sidePanelSearchState } from '@/side-panel/states/sidePanelSearchState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCoreObjectsCommands = () => {
  const { t } = useLingui();
  const { isInPreviewMode, commandMenuContextApi } =
    useContext(CommandMenuContext);
  const sidePanelSearch = useAtomStateValue(sidePanelSearchState);

  const canDeleteWorkflows = useHasPermissionFlag(
    PermissionFlagType.WORKFLOW_DELETE,
  );

  const { coreAgentEditionCommandIds } = useCoreAgentEditionCommands();
  const { coreAgentsIndexCommandIds } = useCoreAgentsIndexCommands();
  const { coreAgentPageCommandIds } = useCoreAgentPageCommands();
  const { coreAgentsSelectionCommandIds } = useCoreAgentsSelectionCommands();
  const { coreAgentsObjectSectionContext, coreAgentSelectionSectionContext } =
    useCoreAgentSectionContexts();
  const {
    coreLogicFunctionsIndexCommandIds,
    coreLogicFunctionPageCommandIds,
    coreLogicFunctionsObjectSectionContext,
    coreLogicFunctionPageSectionContext,
  } = useCoreLogicFunctionsCommands();
  const {
    coreLogicFunctionsSelectionCommandIds,
    coreLogicFunctionsSelectionSectionContext,
  } = useCoreLogicFunctionsSelectionCommands();
  const {
    coreWebhooksIndexCommandIds,
    coreWebhooksSelectionCommandIds,
    coreWebhooksObjectSectionContext,
    coreWebhooksSelectionSectionContext,
  } = useCoreWebhooksCommands();

  const isOnCoreWorkflowsIndex =
    commandMenuContextApi.pageType === ContextStorePageType.Index &&
    commandMenuContextApi.nativePageKey === 'workflows';

  const isOnCoreWorkflowShowPage =
    commandMenuContextApi.pageType === ContextStorePageType.Record &&
    commandMenuContextApi.nativePageKey === 'workflows';

  const openCoreWorkflowIds = commandMenuContextApi.selectedRecords
    .map(({ id }) => id)
    .filter(isDefined);
  const indexSelectedCoreWorkflowIds = useSelectedCoreObjectIds({
    selectionState: coreWorkflowsSelectionState,
    filterSettingsState: coreWorkflowsFilterSettingsState,
  });
  const selectedCoreWorkflowIds = isOnCoreWorkflowShowPage
    ? openCoreWorkflowIds
    : indexSelectedCoreWorkflowIds;

  const matchesSidePanelSearch = (label: string) =>
    isMatchingSidePanelSearch({ label, sidePanelSearch });

  const coreWorkflowFiltersCommandLabel = t`Filter workflows`;

  const shouldDisplayCoreWorkflowFiltersCommand =
    isOnCoreWorkflowsIndex &&
    !isInPreviewMode &&
    matchesSidePanelSearch(coreWorkflowFiltersCommandLabel);

  const coreWorkflowsDeleteCommandLabel =
    selectedCoreWorkflowIds.length === 1
      ? t`Delete Workflow`
      : t`Delete Workflows`;

  const shouldDisplayCoreWorkflowsDeleteCommand =
    (isOnCoreWorkflowsIndex || isOnCoreWorkflowShowPage) &&
    !isInPreviewMode &&
    isNonEmptyArray(selectedCoreWorkflowIds) &&
    canDeleteWorkflows &&
    !commandMenuContextApi.selectedRecords.some(
      ({ recordPermissions }) => recordPermissions?.canSoftDelete === false,
    ) &&
    matchesSidePanelSearch(coreWorkflowsDeleteCommandLabel);

  const coreObjectCommandIds = [
    ...(shouldDisplayCoreWorkflowFiltersCommand
      ? [CORE_WORKFLOW_FILTERS_COMMAND_ID]
      : []),
    ...coreAgentsIndexCommandIds,
    ...coreLogicFunctionsIndexCommandIds,
    ...coreWebhooksIndexCommandIds,
  ];

  const coreSelectionCommandIds = [
    ...(shouldDisplayCoreWorkflowsDeleteCommand
      ? [CORE_WORKFLOWS_DELETE_COMMAND_ID]
      : []),
    ...coreLogicFunctionPageCommandIds,
    ...coreLogicFunctionsSelectionCommandIds,
    ...coreWebhooksSelectionCommandIds,
    ...coreAgentEditionCommandIds,
    ...coreAgentPageCommandIds,
    ...coreAgentsSelectionCommandIds,
  ];

  const coreSelectionSectionContext =
    isOnCoreWorkflowsIndex && isNonEmptyArray(selectedCoreWorkflowIds)
      ? {
          label: getSelectedRecordsCountLabel({
            objectMetadataItem: {
              labelSingular: t`Workflow`,
              labelPlural: t`Workflows`,
            },
            numberOfSelectedRecords: selectedCoreWorkflowIds.length,
          }),
        }
      : (coreAgentSelectionSectionContext ??
        coreLogicFunctionPageSectionContext ??
        coreLogicFunctionsSelectionSectionContext ??
        coreWebhooksSelectionSectionContext);

  return {
    coreObjectCommandIds,
    coreObjectSectionContext:
      coreAgentsObjectSectionContext ??
      coreLogicFunctionsObjectSectionContext ??
      coreWebhooksObjectSectionContext,
    coreSelectionCommandIds,
    coreSelectionSectionContext,
    coreWorkflowFiltersCommandLabel,
    shouldDisplayCoreWorkflowFiltersCommand,
    coreWorkflowsDeleteCommandLabel,
    shouldDisplayCoreWorkflowsDeleteCommand,
    selectedCoreWorkflowIds,
    isOnCoreWorkflowShowPage,
  };
};
