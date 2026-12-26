import { type PermissionApplication } from '@/applications/types/PermissionApplication';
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
  | 'permissionFlags'
  | 'roleApplications';

export type SettingsRoleFormPermissionFlag = Pick<
  SettingsRolePermissionsSettingPermission,
  'universalIdentifier' | 'label' | 'description'
>;

export type SettingsRoleForm = {
  values: Omit<
    RoleWithPartialMembers,
    RoleValueOutsideTheForm | RoleValueGroupedInTheForm
  > & {
    assignableTo: (typeof SETTINGS_ROLE_APPLICABILITY_OPTIONS)[number]['key'][];
    recordPermissions: SettingsRoleObjectPermissionKey[];
    hasAllSettingsPages: boolean;
    settingsPages: string[];
    hasAllActions: boolean;
    actions: string[];
    usableApplicationIds: string[];
  };
  settingsPagePermissionFlags: SettingsRoleFormPermissionFlag[];
  actionPermissionFlags: SettingsRoleFormPermissionFlag[];
  applications: PermissionApplication[];
  canSwitchAllSettingsPagesAccess: boolean;
  canSwitchAllActionsAccess: boolean;
};
