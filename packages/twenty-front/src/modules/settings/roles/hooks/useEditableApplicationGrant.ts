import { isDefined } from 'twenty-shared/utils';

import { useInstalledApplications } from '@/applications/hooks/useInstalledApplications';
import { getApplicationDisplayName } from '@/applications/utils/getApplicationDisplayName';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useCanEditApplicationGrants } from '@/settings/applications/hooks/useCanEditApplicationGrants';
import { useSettingsPersistedRoleManifest } from '@/settings/roles/hooks/useSettingsPersistedRoleManifest';
import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { ApplicationRegistrationSourceType } from '~/generated-metadata/graphql';

type EditableApplicationGrant = {
  applicationId: string;
  constraints: ApplicationGrantConstraints;
};

export const useEditableApplicationGrant = (
  roleId: string,
): EditableApplicationGrant | undefined => {
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const canEditApplicationGrants = useCanEditApplicationGrants();
  const application = useInstalledApplications().find(
    ({ grantRoleId }) => grantRoleId === roleId,
  );
  const grantedRole = useSettingsPersistedRoleManifest(roleId);
  const requestedRole = useSettingsPersistedRoleManifest(
    application?.requestedRoleId ?? '',
  );

  if (
    !canEditApplicationGrants ||
    !isDefined(application) ||
    !isDefined(grantedRole) ||
    (isDefined(application.requestedRoleId) && !isDefined(requestedRole)) ||
    // LOCAL apps' grant mirrors their request on every sync, so there is nothing to extend
    application.applicationRegistration?.sourceType ===
      ApplicationRegistrationSourceType.LOCAL
  ) {
    return undefined;
  }

  return {
    applicationId: application.id,
    constraints: {
      requestedRole: requestedRole ?? {},
      grantedRole,
      applicationName: getApplicationDisplayName({
        application,
        currentWorkspace,
      }),
    },
  };
};
