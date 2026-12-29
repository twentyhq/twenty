import { type ItemPermissionFlagType } from '@/application/twentyPermissionFlagType';

import { ItemPermissionFlag } from './ItemPermissionFlag';
import { PermissionFlagType } from './PermissionFlagType';

// TODO(@FelixMalfait): remove once roles store item flags; today no role does, so a role flag grants each one
export const PERMISSION_FLAG_TYPE_BY_ITEM_PERMISSION_FLAG = {
  [ItemPermissionFlag.WORKFLOW_READ]: PermissionFlagType.WORKFLOWS,
  [ItemPermissionFlag.WORKFLOW_CREATE]: PermissionFlagType.WORKFLOWS,
  [ItemPermissionFlag.WORKFLOW_CREATE_PRIVATE]: PermissionFlagType.WORKFLOWS,
  [ItemPermissionFlag.WORKFLOW_UPDATE]: PermissionFlagType.WORKFLOWS,
  [ItemPermissionFlag.WORKFLOW_DELETE]: PermissionFlagType.WORKFLOWS,
  [ItemPermissionFlag.WORKFLOW_RUN]: PermissionFlagType.WORKFLOWS,
  [ItemPermissionFlag.LOGIC_FUNCTION_READ]: PermissionFlagType.WORKFLOWS,
  [ItemPermissionFlag.LOGIC_FUNCTION_CREATE]: PermissionFlagType.WORKFLOWS,
  [ItemPermissionFlag.LOGIC_FUNCTION_UPDATE]: PermissionFlagType.WORKFLOWS,
  [ItemPermissionFlag.LOGIC_FUNCTION_DELETE]: PermissionFlagType.WORKFLOWS,
  [ItemPermissionFlag.LOGIC_FUNCTION_RUN]: PermissionFlagType.WORKFLOWS,
  [ItemPermissionFlag.AGENT_READ]: PermissionFlagType.AI,
  [ItemPermissionFlag.AGENT_CREATE]: PermissionFlagType.AI_SETTINGS,
  [ItemPermissionFlag.AGENT_CREATE_PRIVATE]: PermissionFlagType.AI_SETTINGS,
  [ItemPermissionFlag.AGENT_UPDATE]: PermissionFlagType.AI_SETTINGS,
  [ItemPermissionFlag.AGENT_DELETE]: PermissionFlagType.AI_SETTINGS,
  [ItemPermissionFlag.AGENT_RUN]: PermissionFlagType.AI,
  [ItemPermissionFlag.VIEW_CREATE]: PermissionFlagType.VIEWS,
  [ItemPermissionFlag.VIEW_UPDATE]: PermissionFlagType.VIEWS,
  [ItemPermissionFlag.VIEW_DELETE]: PermissionFlagType.VIEWS,
} as const satisfies Record<ItemPermissionFlagType, PermissionFlagType>;
