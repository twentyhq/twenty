import { type PermissionFlagType } from '~/generated-metadata/graphql';

export type SettingsRequiredAccess =
  | { permissionFlag: PermissionFlagType }
  | { userRight: 'canAccessFullAdminPanel' | 'canImpersonate' };
