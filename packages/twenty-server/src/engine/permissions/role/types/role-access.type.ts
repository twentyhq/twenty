import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type ApplicationPermission } from 'src/engine/permissions/role/types/application-permission.type';

export type RoleAccess = Pick<
  FlatRole,
  'canUpdateAllSettings' | 'canAccessAllTools' | 'canAccessAllApplications'
> & {
  hasExplicitPermissionFlag: (
    permissionFlagUniversalIdentifier: string,
  ) => boolean;
  findApplicationPermission: (
    applicationUniversalIdentifier: string,
  ) => ApplicationPermission | undefined;
};
