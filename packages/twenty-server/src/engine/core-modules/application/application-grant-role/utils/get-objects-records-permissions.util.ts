import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';

import { type RolePermissionsManifest } from 'src/engine/core-modules/application/application-grant-role/types/role-permissions-manifest.type';

export const getObjectsRecordsPermissions = (
  permissions: RolePermissionsManifest,
): ObjectRecordsPermissionsManifest[] =>
  permissions.recordsPermissions.objects ?? [];
