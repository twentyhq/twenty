import { type ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION } from 'src/engine/core-modules/application/application-grant-role/constants/all-objects-switch-by-object-permission-action.constant';

export type ObjectPermissionAction =
  keyof typeof ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION;
