import {
  type AllRecordsPermissionsManifest,
  type ObjectRecordsPermissionsManifest,
} from 'twenty-shared/application';

import { type APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-settings-switches.constant';

export type RecordsPermissionAction = keyof AllRecordsPermissionsManifest;

export type ApplicationGrantRoleSettingsSwitch =
  (typeof APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES)[number];

// An action left out inherits the role-level value
export type ApplicationGrantRoleObjectRecordsPermissions = Pick<
  ObjectRecordsPermissionsManifest,
  'objectUniversalIdentifier' | RecordsPermissionAction
>;

export type ApplicationGrantRolePermissions = Record<
  ApplicationGrantRoleSettingsSwitch,
  boolean
> & {
  recordsPermissions: Required<AllRecordsPermissionsManifest> & {
    objects: ApplicationGrantRoleObjectRecordsPermissions[];
  };
  permissionFlagUniversalIdentifiers: string[];
};

// Same shape, where each true value waits for an approval
export type ApplicationGrantRolePendingPermissions =
  ApplicationGrantRolePermissions;
