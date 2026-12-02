import { ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION } from 'src/engine/core-modules/application/application-grant-role/constants/all-objects-switch-by-object-permission-action.constant';

export const APPLICATION_GRANT_ROLE_SWITCHES = [
  ...Object.values(ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION),
  'canUpdateAllSettings',
  'canAccessAllTools',
  'canAccessAllAgentChatChannels',
] as const;
