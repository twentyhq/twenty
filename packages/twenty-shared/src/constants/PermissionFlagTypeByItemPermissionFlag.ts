import { type ItemPermissionFlagType } from '@/application/twentyPermissionFlagType';

import { ItemPermissionFlag } from './ItemPermissionFlag';
import { PermissionFlagType } from './PermissionFlagType';

// null when no broad flag covers the action, so a role holds it only by itself
// TODO(@FelixMalfait): remove once every role holds item flags instead of the broad flags that cover them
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
  [ItemPermissionFlag.WEBHOOK_READ]: PermissionFlagType.API_KEYS_AND_WEBHOOKS,
  [ItemPermissionFlag.WEBHOOK_CREATE]: PermissionFlagType.API_KEYS_AND_WEBHOOKS,
  [ItemPermissionFlag.WEBHOOK_UPDATE]: PermissionFlagType.API_KEYS_AND_WEBHOOKS,
  [ItemPermissionFlag.WEBHOOK_DELETE]: PermissionFlagType.API_KEYS_AND_WEBHOOKS,
  [ItemPermissionFlag.VIEW_READ]: null,
  [ItemPermissionFlag.VIEW_CREATE]: PermissionFlagType.VIEWS,
  [ItemPermissionFlag.VIEW_UPDATE]: PermissionFlagType.VIEWS,
  [ItemPermissionFlag.VIEW_DELETE]: PermissionFlagType.VIEWS,
  [ItemPermissionFlag.INBOX_CHANNEL_OPEN]: null,
} as const satisfies Record<ItemPermissionFlagType, PermissionFlagType | null>;
