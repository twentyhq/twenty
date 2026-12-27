import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { type SETTINGS_ROLE_APPLICABILITY_OPTIONS } from '@/settings/roles/role-settings/constants/SettingsRoleApplicabilityOptions';
import { type RoleManifest } from 'twenty-shared/application';

export type SettingsRoleFormPermissionFlag = Pick<
  SettingsRolePermissionsSettingPermission,
  'universalIdentifier' | 'label' | 'description'
>;

export type SettingsRoleForm = {
  values: Pick<
    RoleManifest,
    | 'label'
    | 'icon'
    | 'description'
    | 'canAccessAllApplications'
    | 'canAccessAllInboxChannels'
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
