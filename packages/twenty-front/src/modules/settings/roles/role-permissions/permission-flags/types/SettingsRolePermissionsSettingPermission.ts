import { type IconComponent } from 'twenty-ui/icon';

export type SettingsRolePermissionsSettingPermission = {
  universalIdentifier: string;
  applicationId: string;
  permissionType: string;
  label: string;
  description: string;
  Icon: IconComponent;
  isRelevantForUsers: boolean;
  isRelevantForAgents: boolean;
  isRelevantForApiKeys: boolean;
};
