import {
  type ObjectRecordsPermissionsManifest,
  type RoleManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';

export const getRoleWithUpdatedObject = ({
  role,
  objectUniversalIdentifier,
  getUpdatedObject,
}: {
  role: RoleManifest;
  objectUniversalIdentifier: string;
  getUpdatedObject: (
    object: ObjectRecordsPermissionsManifest,
  ) => ObjectRecordsPermissionsManifest;
}): RoleManifest => {
  const { objects } = role.recordsPermissions;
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
