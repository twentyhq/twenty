import { isDefined } from 'twenty-shared/utils';

import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';

export const getRequiredObjectOperations = ({
  applicationGrantConstraints,
  objectUniversalIdentifier,
}: {
  applicationGrantConstraints: ApplicationGrantConstraints | undefined;
  objectUniversalIdentifier?: string;
}): SettingsRoleObjectPermissionKey[] => {
  if (!isDefined(applicationGrantConstraints)) {
    return [];
  }

  const { requestedRole, grantedRole } = applicationGrantConstraints;
  const grantedOperations = getObjectOperations({
    role: grantedRole,
    objectUniversalIdentifier,
  });

  return getObjectOperations({
    role: requestedRole,
    objectUniversalIdentifier,
  }).filter((operation) => grantedOperations.includes(operation));
};
