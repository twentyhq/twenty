import { isThirdPartyApplication } from '@/applications/utils/isThirdPartyApplication';
import { useCoreWorkflowVersionContent } from '@/object-core/workflows/hooks/useCoreWorkflowVersionContent';
import { CORE_WORKFLOW_VERSION_LIFECYCLE_ENGINE_COMPONENT_KEYS } from '@/object-core/workflows/constants/CoreWorkflowVersionLifecycleEngineComponentKeys';
import { getCoreWorkflowReadOnlyVersionIdOnScreen } from '@/object-core/workflows/utils/getCoreWorkflowReadOnlyVersionIdOnScreen';
import { isCoreWorkflowVersionActivatable } from '@/object-core/workflows/utils/isCoreWorkflowVersionActivatable';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isWorkflowLayoutManual } from '@/workflow/workflow-diagram/utils/isWorkflowLayoutManual';
import { type CommandMenuContextApi } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useLocation } from 'react-router-dom';

import { type CommandMenuContextType } from '@/command-menu-item/contexts/CommandMenuContext';
import { useCoreWorkflowsWithCurrentVersions } from '@/command-menu-item/hooks/useCoreWorkflowsWithCurrentVersions';

import { CommandMenuContextProviderContent } from './CommandMenuContextProviderContent';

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
          isActivatable: isCoreWorkflowVersionActivatable({
            coreWorkflowVersion: versionOnScreen,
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
      allowedRecordSelectionEngineComponentKeys={
        isDefined(readOnlyVersionIdOnScreen)
          ? CORE_WORKFLOW_VERSION_LIFECYCLE_ENGINE_COMPONENT_KEYS
          : undefined
      }
    >
      {children}
    </CommandMenuContextProviderContent>
  );
};
