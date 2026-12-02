import { type ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION } from 'src/engine/core-modules/application/application-grant-role/constants/all-objects-switch-by-object-permission-action.constant';
import { type APPLICATION_GRANT_ROLE_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-switches.constant';

export type ObjectPermissionAction =
  keyof typeof ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION;

export type ApplicationGrantRoleSwitch =
  (typeof APPLICATION_GRANT_ROLE_SWITCHES)[number];

// null inherits the matching "all objects" switch
export type ApplicationGrantRoleObjectPermission = Record<
  ObjectPermissionAction,
  boolean | null
>;

export type ApplicationGrantRolePermissions = {
  switches: Record<ApplicationGrantRoleSwitch, boolean>;
  objectPermissionByObjectUniversalIdentifier: Partial<
    Record<string, ApplicationGrantRoleObjectPermission>
  >;
  permissionFlagUniversalIdentifiers: string[];
};

export type ApplicationGrantRolePendingPermissions = {
  switches: ApplicationGrantRoleSwitch[];
  objectPermissions: {
    objectUniversalIdentifier: string;
    actions: ObjectPermissionAction[];
  }[];
  permissionFlagUniversalIdentifiers: string[];
};
