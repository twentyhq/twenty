import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

export type PermissionFlagGrants = Pick<
  FlatRole,
  'canUpdateAllSettings' | 'canAccessAllTools'
> & {
  permissionFlagUniversalIdentifiers: string[];
};
