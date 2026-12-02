import { ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION } from 'src/engine/core-modules/application/application-grant-role/constants/all-objects-switch-by-object-permission-action.constant';
import {
  type ApplicationGrantRolePermissions,
  type ObjectPermissionAction,
} from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions.type';

export const getExplicitObjectPermission = ({
  permissions,
  objectUniversalIdentifier,
  action,
}: {
  permissions: ApplicationGrantRolePermissions;
  objectUniversalIdentifier: string;
  action: ObjectPermissionAction;
}): boolean | null =>
  permissions.objectPermissionByObjectUniversalIdentifier[
    objectUniversalIdentifier
  ]?.[action] ?? null;

export const getEffectiveObjectPermission = (args: {
  permissions: ApplicationGrantRolePermissions;
  objectUniversalIdentifier: string;
  action: ObjectPermissionAction;
}): boolean =>
  getExplicitObjectPermission(args) ??
  args.permissions.switches[
    ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION[args.action]
  ];
