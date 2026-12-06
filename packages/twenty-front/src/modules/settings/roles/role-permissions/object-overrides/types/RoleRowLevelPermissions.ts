import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

export type RoleRowLevelPermissions = Pick<
  RoleWithPartialMembers,
  | 'rowLevelPermissionPredicateGroups'
  | 'rowLevelPermissionPredicates'
  | 'rowLevelPermissionFieldPermissions'
>;
