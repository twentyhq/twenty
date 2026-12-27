import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { getApplicationDisplayName } from '@/applications/utils/getApplicationDisplayName';
import { isTwentyStandardApplication } from '@/applications/utils/isTwentyStandardApplication';
import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';

// Twenty's own app is granted through its settings pages and actions, not as an app
export const getPermissionApplications = (
  currentWorkspace: Pick<
    CurrentWorkspace,
    'installedApplications' | 'workspaceCustomApplication'
  > | null,
): PermissionApplication[] =>
  (currentWorkspace?.installedApplications ?? [])
    .filter((application) => !isTwentyStandardApplication(application))
    .map((application) => ({
      id: application.id,
      universalIdentifier: application.universalIdentifier,
      name: getApplicationDisplayName({ application, currentWorkspace }),
    }))
    .toSorted((applicationA, applicationB) =>
      applicationA.name.localeCompare(applicationB.name),
    );
