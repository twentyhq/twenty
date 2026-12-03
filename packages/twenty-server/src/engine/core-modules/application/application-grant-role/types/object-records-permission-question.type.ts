import { type RecordsPermissionAction } from 'src/engine/core-modules/application/application-grant-role/types/records-permission-action.type';
import { type RolePermissionsManifest } from 'src/engine/core-modules/application/application-grant-role/types/role-permissions-manifest.type';

export type ObjectRecordsPermissionQuestion = {
  permissions: RolePermissionsManifest;
  objectUniversalIdentifier: string;
  action: RecordsPermissionAction;
};
