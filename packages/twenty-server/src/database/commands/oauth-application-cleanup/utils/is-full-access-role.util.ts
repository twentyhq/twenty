import { type RoleEntity } from 'src/engine/metadata-modules/role/role.entity';

export const isFullAccessRole = (
  role: Pick<
    RoleEntity,
    | 'canUpdateAllSettings'
    | 'canAccessAllTools'
    | 'canAccessAllInboxChannels'
    | 'canAccessAllApplications'
    | 'canReadAllObjectRecords'
    | 'canCreateAllObjectRecords'
    | 'canUpdateAllObjectRecords'
    | 'canSoftDeleteAllObjectRecords'
    | 'canDestroyAllObjectRecords'
    | 'objectPermissions'
    | 'fieldPermissions'
    | 'roleApplications'
    | 'rowLevelPermissionRules'
    | 'rowLevelPermissionPredicates'
  >,
): boolean =>
  role.canUpdateAllSettings &&
  role.canAccessAllTools &&
  role.canAccessAllInboxChannels &&
  role.canAccessAllApplications &&
  role.canReadAllObjectRecords &&
  role.canCreateAllObjectRecords &&
  role.canUpdateAllObjectRecords &&
  role.canSoftDeleteAllObjectRecords &&
  role.canDestroyAllObjectRecords &&
  role.objectPermissions.length === 0 &&
  role.fieldPermissions.length === 0 &&
  role.roleApplications.length === 0 &&
  role.rowLevelPermissionRules.length === 0 &&
  role.rowLevelPermissionPredicates.length === 0;
