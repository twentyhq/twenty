import { isTwentyStandardApplication } from '@/applications/utils/isTwentyStandardApplication';
import { isWorkspaceCustomApplication } from '@/applications/utils/isWorkspaceCustomApplication';
import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';

// Every role may use the standard and the workspace's own application
export const getRoleAuthorizableApplications = (
  currentWorkspace: Pick<
    CurrentWorkspace,
    'installedApplications' | 'workspaceCustomApplication'
  > | null,
) =>
  (currentWorkspace?.installedApplications ?? [])
    .filter(
      (application) =>
        !isTwentyStandardApplication(application) &&
        !isWorkspaceCustomApplication(application, currentWorkspace),
    )
    .toSorted((applicationA, applicationB) =>
      applicationA.name.localeCompare(applicationB.name),
    );
