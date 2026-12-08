import { type ROLE_SETTINGS_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-settings-columns.constant';
import { ApplicationSettingsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-settings-permission.enum';

export const SETTINGS_PERMISSION_BY_ROLE_SETTINGS_COLUMN = {
  canUpdateAllSettings: ApplicationSettingsPermission.CAN_UPDATE_ALL_SETTINGS,
  canAccessAllTools: ApplicationSettingsPermission.CAN_ACCESS_ALL_TOOLS,
  canAccessAllAgentChatChannels:
    ApplicationSettingsPermission.CAN_ACCESS_ALL_AGENT_CHAT_CHANNELS,
} as const satisfies Record<
  (typeof ROLE_SETTINGS_COLUMNS)[number],
  ApplicationSettingsPermission
>;
