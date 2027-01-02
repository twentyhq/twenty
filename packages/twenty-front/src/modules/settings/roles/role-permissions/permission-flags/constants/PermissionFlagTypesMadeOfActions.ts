import { PermissionFlagType } from 'twenty-shared/constants';

// These broad flags open nothing beyond their actions, so a role can hold the actions instead.
// AI and AI_SETTINGS also open the chat and the AI settings, so they stay separate checkboxes.
export const PERMISSION_FLAG_TYPES_MADE_OF_ACTIONS: PermissionFlagType[] = [
  PermissionFlagType.WORKFLOWS,
  PermissionFlagType.VIEWS,
  PermissionFlagType.LAYOUTS,
];
