import {
  type ObjectRecordsPermissionsManifest,
  type RoleRecordsPermissionsManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';

export const getRoleWithUpdatedObject = <
  TRole extends { recordsPermissions?: RoleRecordsPermissionsManifest },
>({
  role,
  objectUniversalIdentifier,
  getUpdatedObject,
}: {
  role: TRole;
  objectUniversalIdentifier: string;
  getUpdatedObject: (
    object: ObjectRecordsPermissionsManifest,
  ) => ObjectRecordsPermissionsManifest;
}): TRole => {
  const objects = role.recordsPermissions?.objects ?? [];
  const existingObject = getObjectRecordsPermissions({
    role,
    objectUniversalIdentifier,
  });

  return {
    ...role,
    recordsPermissions: {
      ...role.recordsPermissions,
      objects: isDefined(existingObject)
        ? objects.map((object) =>
            object === existingObject ? getUpdatedObject(object) : object,
          )
        : [...objects, getUpdatedObject({ objectUniversalIdentifier })],
    },
  };
};
