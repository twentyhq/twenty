import { type ApplicationAccess } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';

export const getRequiredApplicationAccess = ({
  applicationGrantConstraints,
  application,
}: {
  applicationGrantConstraints: ApplicationGrantConstraints | undefined;
  application: Pick<PermissionApplication, 'universalIdentifier'>;
}): ApplicationAccess => {
  if (!isDefined(applicationGrantConstraints)) {
    return { canAccessApplication: false, canAccessAllPermissionFlags: false };
  }

  const requestedAccess = getRoleApplicationAccess({
    role: applicationGrantConstraints.requestedRole,
    application,
  });
  const grantedAccess = getRoleApplicationAccess({
    role: applicationGrantConstraints.grantedRole,
    application,
  });

  return {
    canAccessApplication:
      requestedAccess.canAccessApplication &&
      grantedAccess.canAccessApplication,
    canAccessAllPermissionFlags:
      requestedAccess.canAccessAllPermissionFlags &&
      grantedAccess.canAccessAllPermissionFlags,
  };
};
