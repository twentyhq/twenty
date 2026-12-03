import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type ObjectPermissionAction } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-action.type';

export type ObjectPermissionQuestion = {
  permissions: GrantRolePermissions;
  objectUniversalIdentifier: string;
  action: ObjectPermissionAction;
};
