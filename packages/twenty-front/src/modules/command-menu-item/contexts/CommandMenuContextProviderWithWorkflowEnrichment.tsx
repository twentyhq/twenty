import { isThirdPartyApplication } from '@/applications/utils/isThirdPartyApplication';
import { useCoreWorkflowVersionContent } from '@/object-core/workflows/hooks/useCoreWorkflowVersionContent';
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
        ? workflowWithCurrentVersion.versions.find(
            (version) => version.id === readOnlyVersionIdOnScreen,
          )
        : undefined;

      if (isShowingReadOnlyVersion && !isDefined(versionOnScreen)) {
        return record;
      }

      const isVersionOnScreenActivatable =
        isDefined(versionOnScreen) &&
        isCoreWorkflowVersionActivatable({
          coreWorkflowVersion: versionOnScreen,
          lastPublishedVersionId:
            workflowWithCurrentVersion.lastPublishedVersionId,
        });

      if (
        isVersionOnScreenActivatable &&
        readOnlyVersionContentOnScreen?.id !== versionOnScreen.id
      ) {
        return record;
      }

      return {
        ...record,
        currentVersion: isDefined(versionOnScreen)
          ? {
              ...(isVersionOnScreenActivatable
                ? readOnlyVersionContentOnScreen
                : versionOnScreen),
              hasManualLayout: false,
            }
          : {
              ...workflowWithCurrentVersion.currentVersion,
              hasManualLayout: isWorkflowLayoutManual(
                workflowWithCurrentVersion.currentVersion,
              ),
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
      isReadOnlyWorkflowVersionOnScreen={isDefined(readOnlyVersionIdOnScreen)}
    >
      {children}
    </CommandMenuContextProviderContent>
  );
};
