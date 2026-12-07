import { type PermissionFlagType } from '~/generated-metadata/graphql';

export type SettingsRequiredAccess =
  | { permissionFlag: PermissionFlagType }
  | { serverAdminPermission: 'canAccessFullAdminPanel' | 'canImpersonate' };
