import { ItemPermissionFlag } from './ItemPermissionFlag';
import { PermissionFlagType } from './PermissionFlagType';

export const TWENTY_PERMISSION_FLAGS = {
  ...PermissionFlagType,
  ...ItemPermissionFlag,
} as const;
