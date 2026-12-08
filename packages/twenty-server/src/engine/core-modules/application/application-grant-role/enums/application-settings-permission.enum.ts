import { registerEnumType } from '@nestjs/graphql';

export enum ApplicationSettingsPermission {
  CAN_UPDATE_ALL_SETTINGS = 'CAN_UPDATE_ALL_SETTINGS',
  CAN_ACCESS_ALL_TOOLS = 'CAN_ACCESS_ALL_TOOLS',
  CAN_ACCESS_ALL_AGENT_CHAT_CHANNELS = 'CAN_ACCESS_ALL_AGENT_CHAT_CHANNELS',
}

registerEnumType(ApplicationSettingsPermission, {
  name: 'ApplicationSettingsPermission',
});
