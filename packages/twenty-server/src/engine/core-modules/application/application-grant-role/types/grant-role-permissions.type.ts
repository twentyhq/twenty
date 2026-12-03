import { type ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION } from 'src/engine/core-modules/application/application-grant-role/constants/all-objects-switch-by-object-permission-action.constant';
import { type APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-settings-switches.constant';
import { type ObjectPermissionAction } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-action.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

// A role's permission columns with its object permission rows and flags
export type GrantRolePermissions = {
  role: Pick<
    FlatRole,
    | (typeof ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION)[ObjectPermissionAction]
    | (typeof APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES)[number]
  >;
  objectPermissions: Pick<
    FlatObjectPermission,
    'objectMetadataUniversalIdentifier' | ObjectPermissionAction
  >[];
  permissionFlagUniversalIdentifiers: string[];
};
