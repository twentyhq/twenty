import { ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION } from 'src/engine/core-modules/application/application-grant-role/constants/all-objects-switch-by-object-permission-action.constant';
import { type ObjectPermissionAction } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions.type';

export const OBJECT_PERMISSION_ACTIONS = Object.keys(
  ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION,
) as ObjectPermissionAction[];
