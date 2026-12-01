import { getApplicationDisplayName } from '@/applications/utils/getApplicationDisplayName';
import { isDefined } from 'twenty-shared/utils';

export const getAppEventSelectOptions = ({
  appEvents,
  currentWorkspace,
}: {
  appEvents: {
    universalIdentifier: string;
    applicationId: string;
    label: string;
  }[];
  currentWorkspace:
    | {
        installedApplications: {
          id: string;
          name: string;
          universalIdentifier?: string | null;
        }[];
        workspaceCustomApplication?: { id?: string | null } | null;
      }
    | null
    | undefined;
}) =>
  appEvents.map((appEvent) => {
    const application = currentWorkspace?.installedApplications.find(
      (installedApplication) =>
        installedApplication.id === appEvent.applicationId,
    );
    const applicationName = isDefined(application)
      ? getApplicationDisplayName({ application, currentWorkspace })
      : undefined;

    return {
      applicationId: appEvent.applicationId,
      label: appEvent.label,
      value: appEvent.universalIdentifier,
      contextualText: applicationName,
      searchKeywords: isDefined(applicationName)
        ? `${appEvent.label} ${applicationName}`
        : appEvent.label,
    };
  });
