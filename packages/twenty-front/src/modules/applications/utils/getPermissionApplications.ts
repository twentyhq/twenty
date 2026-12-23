import { getApplicationKind } from 'twenty-shared/application';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { getApplicationDisplayName } from '@/applications/utils/getApplicationDisplayName';
import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';

// Twenty's own app is granted through its settings pages and actions, not as an app
export const getPermissionApplications = (
  currentWorkspace: Pick<
    CurrentWorkspace,
    'installedApplications' | 'workspaceCustomApplication'
  > | null,
): PermissionApplication[] => {
  const installedApplications = currentWorkspace?.installedApplications ?? [];
  const workspaceCustomApplicationUniversalIdentifier =
    installedApplications.find(
      ({ id }) => id === currentWorkspace?.workspaceCustomApplication?.id,
    )?.universalIdentifier;

  return installedApplications
    .flatMap((application) => {
      const kind = getApplicationKind({
        applicationUniversalIdentifier: application.universalIdentifier,
        workspaceCustomApplicationUniversalIdentifier,
      });

      return kind === 'twentyStandard'
        ? []
        : [
            {
              id: application.id,
              universalIdentifier: application.universalIdentifier,
              name: getApplicationDisplayName({
                application,
                currentWorkspace,
              }),
              kind,
            },
          ];
    })
    .toSorted((applicationA, applicationB) =>
      applicationA.name.localeCompare(applicationB.name),
    );
};
