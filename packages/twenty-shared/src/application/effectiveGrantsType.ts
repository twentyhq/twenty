import { type RecordsPermissions } from '@/application/recordsPermissionActionType';
import { type RoleAccess } from '@/application/roleAccessType';
import { type RoleRecordsPermissionsManifest } from '@/application/roleManifestType';
import { type RolePermissionGrants } from '@/application/rolePermissionGrantsSchema';

// a role manifest also declares row-level rules, which grants alone never carry
export type DeclaredRoleGrants = Omit<
  RolePermissionGrants,
  'recordsPermissions'
> & {
  recordsPermissions?: RoleRecordsPermissionsManifest;
};

export type EffectiveObjectGrants = {
  recordsPermissions: RecordsPermissions;
  // all records or the rows a rule selects
  reachableRecordsPermissions: RecordsPermissions;
  unreadableFields: string[];
  uneditableFields: string[];
  rowLevelRestrictionSignature: string[];
};

export type EffectiveGrants = {
  recordsPermissions: RecordsPermissions;
  objectGrantsByUniversalIdentifier: Partial<
    Record<string, EffectiveObjectGrants>
  >;
  roleAccess: RoleAccess;
  canAccessAllInboxChannels: boolean;
};
