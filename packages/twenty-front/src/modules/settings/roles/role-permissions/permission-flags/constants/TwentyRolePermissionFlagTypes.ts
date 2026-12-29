import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
import { type PermissionFlagPermissionType } from 'twenty-shared/application';
import { IconSettings, IconTool } from 'twenty-ui/icon';

export const TWENTY_ROLE_PERMISSION_FLAG_TYPES = {
  settings: {
    label: SETTINGS_ROLE_FORM_DEFINITION.settingsPages.label,
    Icon: IconSettings,
    allAccessField: 'canUpdateAllSettings',
    allAccessLabel: SETTINGS_ROLE_FORM_DEFINITION.hasAllSettingsPages.label,
  },
  tool: {
    label: SETTINGS_ROLE_FORM_DEFINITION.actions.label,
    Icon: IconTool,
    allAccessField: 'canAccessAllTools',
    allAccessLabel: SETTINGS_ROLE_FORM_DEFINITION.hasAllActions.label,
  },
} as const satisfies Record<PermissionFlagPermissionType, object>;
