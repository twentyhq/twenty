import { DISABLEABLE_OBJECT_PERMISSION_ACTIONS } from 'twenty-shared/application';

import { type ObjectPermissionGrants } from 'src/engine/metadata-modules/flat-object-permission/utils/build-universal-flat-object-permission.util';

export const hasObjectPermissionGrants = ({
  objectPermission,
  grants,
}: {
  objectPermission: ObjectPermissionGrants;
  grants: Partial<ObjectPermissionGrants>;
}): boolean =>
  DISABLEABLE_OBJECT_PERMISSION_ACTIONS.every(
    (action) =>
      grants[action] === undefined ||
      objectPermission[action] === grants[action],
  );
