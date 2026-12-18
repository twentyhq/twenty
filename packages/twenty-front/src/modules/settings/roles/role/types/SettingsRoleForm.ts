import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { type SETTINGS_ROLE_APPLICABILITY_OPTIONS } from '@/settings/roles/role-settings/constants/SettingsRoleApplicabilityOptions';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

export type RoleValueOutsideTheForm =
  | '__typename'
  | 'id'
  | 'universalIdentifier'
  | 'applicationId'
  | 'isEditable'
  | 'areRecordPermissionsEditable'
  | 'workspaceMembers'
  | 'agents'
  | 'apiKeys'
  | 'objectPermissions'
  | 'fieldPermissions'
  | 'rowLevelPermissionFieldPermissions'
  | 'rowLevelPermissionRules'
  | 'rowLevelPermissionPredicates'
  | 'rowLevelPermissionPredicateGroups';

type RoleValueGroupedInTheForm =
  | 'canBeAssignedToUsers'
  | 'canBeAssignedToAgents'
  | 'canBeAssignedToApiKeys'
  | 'canReadAllObjectRecords'
  | 'canUpdateAllObjectRecords'
  | 'canSoftDeleteAllObjectRecords'
  | 'canDestroyAllObjectRecords'
  | 'canUpdateAllSettings'
  | 'canAccessAllTools'
  | 'permissionFlags';

export type SettingsRoleFormPermissionFlag = Pick<
  SettingsRolePermissionsSettingPermission,
  'key' | 'name' | 'description'
>;

export type SettingsRoleFormApplication = { id: string; name: string };

export type SettingsRoleForm = {
  values: Omit<
    RoleWithPartialMembers,
    RoleValueOutsideTheForm | RoleValueGroupedInTheForm
  > & {
    assignableTo: (typeof SETTINGS_ROLE_APPLICABILITY_OPTIONS)[number]['key'][];
    recordPermissions: SettingsRoleObjectPermissionKey[];
    hasAllLayoutPermissions: boolean;
    layoutPermissions: string[];
    hasAllLogicPermissions: boolean;
    logicPermissions: string[];
  };
  layoutPermissionFlags: SettingsRoleFormPermissionFlag[];
  logicPermissionFlags: SettingsRoleFormPermissionFlag[];
  applications: SettingsRoleFormApplication[];
  canSwitchAllAccess: boolean;
};
