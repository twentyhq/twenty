import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import {
  AppPath,
  ContextStorePageType,
  SidePanelPages,
} from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IconFilter, IconTrash } from 'twenty-ui/icon';

import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { getSelectedRecordsCountLabel } from '@/command-menu-item/utils/getSelectedRecordsCountLabel';
import { CORE_OBJECT_COMMAND_IDS } from '@/object-core/commands/constants/CoreObjectCommandIds';
import { type CoreObjectCommands } from '@/object-core/commands/types/CoreObjectCommands';
import { useOpenCoreObjectFiltersSidePanel } from '@/object-core/filters/hooks/useOpenCoreObjectFiltersSidePanel';
import { useDeleteSelectedCoreWorkflows } from '@/object-core/workflows/hooks/useDeleteSelectedCoreWorkflows';
import { getDeleteCoreWorkflowsConfirmationContent } from '@/object-core/workflows/utils/getDeleteCoreWorkflowsConfirmationContent';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useCoreWorkflowsCommands = (): CoreObjectCommands => {
  const { t } = useLingui();
  const navigate = useNavigateApp();
  const { commandMenuContextApi } = useContext(CommandMenuContext);
  const { pageType, nativePageKey, selectedRecords } = commandMenuContextApi;

  const canDeleteWorkflows = useHasPermissionFlag(
    PermissionFlagType.WORKFLOW_DELETE,
  );

  const isIndexPage =
    pageType === ContextStorePageType.Index && nativePageKey === 'workflows';
  const isShowPage =
    pageType === ContextStorePageType.Record && nativePageKey === 'workflows';

  const { deleteSelectedCoreWorkflows, selectedCoreWorkflowIds } =
    useDeleteSelectedCoreWorkflows();
  const workflowIds = isShowPage
    ? selectedRecords.map(({ id }) => id).filter(isDefined)
    : selectedCoreWorkflowIds;

  const { openCoreObjectFiltersSidePanel } = useOpenCoreObjectFiltersSidePanel(
    SidePanelPages.WorkflowCoreFilters,
  );

  const handleConfirmDelete = async () => {
    const wereWorkflowsDeleted = await deleteSelectedCoreWorkflows(workflowIds);

    if (wereWorkflowsDeleted && isShowPage) {
      navigate(AppPath.WorkflowIndexPage);
    }
  };

  return {
    objectCommands: [
      {
        type: 'action',
        id: CORE_OBJECT_COMMAND_IDS.WORKFLOW_FILTERS,
        label: t`Filter workflows`,
        Icon: IconFilter,
        isAvailable: isIndexPage,
        onClick: openCoreObjectFiltersSidePanel,
      },
    ],
    selectionCommands: [
      {
        type: 'confirmation',
        id: CORE_OBJECT_COMMAND_IDS.WORKFLOWS_DELETE,
        label:
          workflowIds.length === 1 ? t`Delete Workflow` : t`Delete Workflows`,
        Icon: IconTrash,
        isAvailable:
          (isIndexPage || isShowPage) &&
          isNonEmptyArray(workflowIds) &&
          canDeleteWorkflows &&
          !selectedRecords.some(
            ({ recordPermissions }) =>
              recordPermissions?.canSoftDelete === false,
          ),
        confirmation: {
          ...getDeleteCoreWorkflowsConfirmationContent(workflowIds.length),
          onConfirm: handleConfirmDelete,
        },
      },
    ],
    objectSectionContext: undefined,
    selectionSectionContext:
      isIndexPage && isNonEmptyArray(workflowIds)
        ? {
            label: getSelectedRecordsCountLabel({
              objectMetadataItem: {
                labelSingular: t`Workflow`,
                labelPlural: t`Workflows`,
              },
              numberOfSelectedRecords: workflowIds.length,
            }),
          }
        : undefined,
  };
};
