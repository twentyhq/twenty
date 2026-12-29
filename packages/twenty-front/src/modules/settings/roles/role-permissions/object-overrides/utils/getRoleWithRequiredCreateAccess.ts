import {
  type RecordsPermissionsGrant,
  resolveCreateGrant,
  type RoleManifest,
} from 'twenty-shared/application';

import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';
import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';

const canCreateRecords = ({
  role,
  objectUniversalIdentifier,
}: {
  role: Partial<Pick<RoleManifest, 'recordsPermissions'>>;
  objectUniversalIdentifier?: string;
}): boolean =>
  resolveCreateGrant(
    getObjectRecordsPermissions({ role, objectUniversalIdentifier }) ?? {},
  ) ??
  resolveCreateGrant(role.recordsPermissions ?? {}) ??
  false;

// No screen shows the create grant and it follows edit, so an edit could silently drop
// a create the app asks for, which the server refuses
export const getRoleWithRequiredCreateAccess = ({
  role,
  applicationGrantConstraints: { requestedRole, grantedRole },
}: {
  role: RoleManifest;
  applicationGrantConstraints: Pick<
    ApplicationGrantConstraints,
    'requestedRole' | 'grantedRole'
  >;
}): RoleManifest => {
  const withRequiredCreateAccess = <
    TRecordsGrant extends RecordsPermissionsGrant,
  >(
    recordsGrant: TRecordsGrant,
    objectUniversalIdentifier?: string,
  ): TRecordsGrant => {
    const isCreateLost =
      canCreateRecords({ role: requestedRole, objectUniversalIdentifier }) &&
      canCreateRecords({ role: grantedRole, objectUniversalIdentifier }) &&
      !canCreateRecords({ role, objectUniversalIdentifier });

    return isCreateLost
      ? { ...recordsGrant, canCreateAllRecords: true }
      : recordsGrant;
  };

  return {
    ...role,
    recordsPermissions: {
      ...withRequiredCreateAccess(role.recordsPermissions),
      objects: role.recordsPermissions.objects.map((object) =>
        withRequiredCreateAccess(object, object.objectUniversalIdentifier),
      ),
    },
  };
};
