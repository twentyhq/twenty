import { isThirdPartyApplication } from '@/applications/utils/isThirdPartyApplication';
import { useCoreWorkflowVersionContent } from '@/object-core/workflows/hooks/useCoreWorkflowVersionContent';
import { getCoreWorkflowReadOnlyVersionIdOnScreen } from '@/object-core/workflows/utils/getCoreWorkflowReadOnlyVersionIdOnScreen';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isWorkflowLayoutManual } from '@/workflow/workflow-diagram/utils/isWorkflowLayoutManual';
import { type CommandMenuContextApi } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useLocation } from 'react-router-dom';
import {
  CommandMenuItemAvailabilityType,
  type CommandMenuItemFieldsFragment,
  EngineComponentKey,
} from '~/generated-metadata/graphql';

import { type CommandMenuContextType } from '@/command-menu-item/contexts/CommandMenuContext';
import { useCoreWorkflowsWithCurrentVersions } from '@/command-menu-item/hooks/useCoreWorkflowsWithCurrentVersions';

import { CommandMenuContextProviderContent } from './CommandMenuContextProviderContent';

const isWorkflowVersionActivatable = ({
  workflowVersion,
  lastPublishedVersionId,
}: {
  workflowVersion: { id: string; status: string };
  lastPublishedVersionId: string | null;
}) =>
  workflowVersion.status === 'DRAFT' ||
  (workflowVersion.status === 'DEACTIVATED' &&
    workflowVersion.id === lastPublishedVersionId);

const WORKFLOW_VERSION_LIFECYCLE_COMMANDS = new Set<EngineComponentKey>([
  EngineComponentKey.ACTIVATE_WORKFLOW,
  EngineComponentKey.DEACTIVATE_WORKFLOW,
]);

const isAllowedOnReadOnlyWorkflowVersion = (
  commandMenuItem: CommandMenuItemFieldsFragment,
) =>
  commandMenuItem.availabilityType !==
    CommandMenuItemAvailabilityType.RECORD_SELECTION ||
  WORKFLOW_VERSION_LIFECYCLE_COMMANDS.has(commandMenuItem.engineComponentKey);

type CommandMenuContextProviderWithWorkflowEnrichmentProps = {
  displayType: CommandMenuContextType['displayType'];
  containerType: CommandMenuContextType['containerType'];
  children: React.ReactNode;
  commandMenuContextApi: CommandMenuContextApi;
  selectedWorkflowRecordIds: string[];
  isInPreviewMode: boolean;
};

export const CommandMenuContextProviderWithWorkflowEnrichment = ({
  displayType,
  containerType,
  children,
  commandMenuContextApi,
  selectedWorkflowRecordIds,
  isInPreviewMode,
}: CommandMenuContextProviderWithWorkflowEnrichmentProps) => {
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { pathname, search } = useLocation();
  const singleSelectedWorkflowId =
    selectedWorkflowRecordIds.length === 1
      ? selectedWorkflowRecordIds[0]
      : undefined;
  const readOnlyVersionIdOnScreen = isDefined(singleSelectedWorkflowId)
    ? getCoreWorkflowReadOnlyVersionIdOnScreen({
        pathname,
        search,
        coreWorkflowId: singleSelectedWorkflowId,
      })
    : undefined;
  const readOnlyVersionContentOnScreen = useCoreWorkflowVersionContent({
    coreWorkflowId: singleSelectedWorkflowId,
    coreWorkflowVersionId: readOnlyVersionIdOnScreen,
  });
  const coreWorkflowsWithCurrentVersions = useCoreWorkflowsWithCurrentVersions(
    selectedWorkflowRecordIds,
  );

  const applicationManagedWorkflowIds = new Set(
    coreWorkflowsWithCurrentVersions
      .filter((workflow) =>
        isThirdPartyApplication({
          application: currentWorkspace?.installedApplications.find(
            (installedApplication) =>
              installedApplication.id === workflow.applicationId,
          ),
          currentWorkspace,
        }),
      )
      .map((workflow) => workflow.id),
  );

  const enrichedSelectedRecords = commandMenuContextApi.selectedRecords.map(
    (record) => {
      const workflowWithCurrentVersion = coreWorkflowsWithCurrentVersions.find(
        (workflow) => workflow.id === record.id,
      );

      if (!isDefined(workflowWithCurrentVersion)) {
        return record;
      }

      const isShowingReadOnlyVersion =
        isDefined(readOnlyVersionIdOnScreen) &&
        record.id === singleSelectedWorkflowId;

      const versionOnScreen = isShowingReadOnlyVersion
        ? readOnlyVersionContentOnScreen
        : workflowWithCurrentVersion.currentVersion;

      if (
        !isDefined(versionOnScreen) ||
        (isShowingReadOnlyVersion &&
          versionOnScreen.id !== readOnlyVersionIdOnScreen)
      ) {
        return record;
      }

      return {
        ...record,
        currentVersion: {
          ...versionOnScreen,
          hasManualLayout: isWorkflowLayoutManual(versionOnScreen),
          isActivatable: isWorkflowVersionActivatable({
            workflowVersion: versionOnScreen,
            lastPublishedVersionId:
              workflowWithCurrentVersion.lastPublishedVersionId,
          }),
        },
        versions: workflowWithCurrentVersion.versions,
        statuses: workflowWithCurrentVersion.statuses,
        lastPublishedVersionId:
          workflowWithCurrentVersion.lastPublishedVersionId,
        ...(applicationManagedWorkflowIds.has(record.id) && {
          recordPermissions: {
            ...record.recordPermissions,
            canUpdate: false,
            canSoftDelete: false,
            canDelete: false,
          },
        }),
      };
    },
  );

  return (
    <CommandMenuContextProviderContent
      displayType={displayType}
      containerType={containerType}
      commandMenuContextApi={{
        ...commandMenuContextApi,
        selectedRecords: enrichedSelectedRecords,
      }}
      isInPreviewMode={isInPreviewMode}
      isCommandMenuItemAllowed={
        isDefined(readOnlyVersionIdOnScreen)
          ? isAllowedOnReadOnlyWorkflowVersion
          : undefined
      }
    >
      {children}
    </CommandMenuContextProviderContent>
  );
};
