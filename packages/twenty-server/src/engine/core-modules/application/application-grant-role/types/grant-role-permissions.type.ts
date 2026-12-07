import { type ROLE_SETTINGS_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-settings-columns.constant';
import { type RecordsPermission } from 'src/engine/core-modules/application/application-grant-role/types/records-permission.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

// Null on an object inherits the all-records value
export type GrantRoleObjectRecordsPermissions = {
  objectUniversalIdentifier: string;
} & Record<RecordsPermission, boolean | null>;

export type GrantRolePermissions = Pick<
  FlatRole,
  (typeof ROLE_SETTINGS_COLUMNS)[number]
> & {
  recordsPermissions: Record<RecordsPermission, boolean> & {
    objects: GrantRoleObjectRecordsPermissions[];
  };
  permissionFlagUniversalIdentifiers: string[];
};
