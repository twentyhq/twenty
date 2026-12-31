import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

export const isFullAccessFlatRole = (
  flatRole: Pick<
    FlatRole,
    | 'canUpdateAllSettings'
    | 'canAccessAllTools'
    | 'canAccessAllInboxChannels'
    | 'canAccessAllApplications'
    | 'canReadAllObjectRecords'
    | 'canCreateAllObjectRecords'
    | 'canUpdateAllObjectRecords'
    | 'canSoftDeleteAllObjectRecords'
    | 'canDestroyAllObjectRecords'
    | 'objectPermissionIds'
    | 'fieldPermissionIds'
    | 'roleApplicationIds'
    | 'rowLevelPermissionRuleIds'
    | 'rowLevelPermissionPredicateIds'
  >,
): boolean =>
  flatRole.canUpdateAllSettings &&
  flatRole.canAccessAllTools &&
  flatRole.canAccessAllInboxChannels &&
  flatRole.canAccessAllApplications &&
  flatRole.canReadAllObjectRecords &&
  flatRole.canCreateAllObjectRecords &&
  flatRole.canUpdateAllObjectRecords &&
  flatRole.canSoftDeleteAllObjectRecords &&
  flatRole.canDestroyAllObjectRecords &&
  flatRole.objectPermissionIds.length === 0 &&
  flatRole.fieldPermissionIds.length === 0 &&
  flatRole.roleApplicationIds.length === 0 &&
  flatRole.rowLevelPermissionRuleIds.length === 0 &&
  flatRole.rowLevelPermissionPredicateIds.length === 0;
