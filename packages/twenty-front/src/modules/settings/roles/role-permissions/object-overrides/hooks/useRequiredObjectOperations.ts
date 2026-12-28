import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SettingsRoleRequiredRecordsContext } from '@/settings/roles/role-permissions/object-overrides/contexts/SettingsRoleRequiredRecordsContext';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';

export const useRequiredObjectOperations = () => {
  const requiredRecords = useContext(SettingsRoleRequiredRecordsContext);

  const getRequiredOperations = (
    objectUniversalIdentifier?: string,
  ): SettingsRoleObjectPermissionKey[] => {
    if (!isDefined(requiredRecords)) {
      return [];
    }

    const grantedOperations = getObjectOperations({
      role: requiredRecords.grantedRole,
      objectUniversalIdentifier,
    });

    return getObjectOperations({
      role: requiredRecords.requestedRole,
      objectUniversalIdentifier,
    }).filter((operation) => grantedOperations.includes(operation));
  };

  const isRequestedObject = (objectUniversalIdentifier: string) =>
    (requiredRecords?.requestedRole.recordsPermissions?.objects ?? []).some(
      (object) =>
        object.objectUniversalIdentifier === objectUniversalIdentifier,
    );

  return {
    isRecordsOnly: isDefined(requiredRecords),
    isRequestedObject,
    requiredReason: requiredRecords?.requiredReason,
    getRequiredOperations,
  };
};
