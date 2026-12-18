import { getApplicationDisplayName } from '@/applications/utils/getApplicationDisplayName';
import { isTwentyStandardApplication } from '@/applications/utils/isTwentyStandardApplication';
import { isWorkspaceCustomApplication } from '@/applications/utils/isWorkspaceCustomApplication';
import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';
import { type SettingsRoleApplication } from '@/settings/roles/role-permissions/applications/types/SettingsRoleApplication';

// Twenty's own app is configured through its settings pages and actions, not as an app
export const getRoleApplications = (
  currentWorkspace: Pick<
    CurrentWorkspace,
    'installedApplications' | 'workspaceCustomApplication'
  > | null,
): SettingsRoleApplication[] =>
  (currentWorkspace?.installedApplications ?? [])
    .filter((application) => !isTwentyStandardApplication(application))
    .map((application) => ({
      id: application.id,
      name: getApplicationDisplayName({ application, currentWorkspace }),
      isWorkspaceCustomApplication: isWorkspaceCustomApplication(
        application,
        currentWorkspace,
      ),
    }))
    .toSorted((applicationA, applicationB) =>
      applicationA.name.localeCompare(applicationB.name),
    );
