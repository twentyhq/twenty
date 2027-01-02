import { type ItemPermissionFlagType } from '@/application/twentyPermissionFlagType';

import { ItemPermissionFlag } from './ItemPermissionFlag';
import { PermissionFlagType } from './PermissionFlagType';

// Empty when no broad flag covers the action, so a role holds it only by itself
// TODO(@FelixMalfait): remove once every role holds item flags instead of the broad flags that cover them
export const PERMISSION_FLAG_TYPES_BY_ITEM_PERMISSION_FLAG = {
  [ItemPermissionFlag.WORKFLOW_READ]: [PermissionFlagType.WORKFLOWS],
  [ItemPermissionFlag.WORKFLOW_CREATE]: [PermissionFlagType.WORKFLOWS],
  [ItemPermissionFlag.WORKFLOW_CREATE_PRIVATE]: [PermissionFlagType.WORKFLOWS],
  [ItemPermissionFlag.WORKFLOW_UPDATE]: [PermissionFlagType.WORKFLOWS],
  [ItemPermissionFlag.WORKFLOW_DELETE]: [PermissionFlagType.WORKFLOWS],
  [ItemPermissionFlag.WORKFLOW_RUN]: [PermissionFlagType.WORKFLOWS],
  [ItemPermissionFlag.LOGIC_FUNCTION_READ]: [PermissionFlagType.WORKFLOWS],
  [ItemPermissionFlag.LOGIC_FUNCTION_CREATE]: [PermissionFlagType.WORKFLOWS],
  [ItemPermissionFlag.LOGIC_FUNCTION_UPDATE]: [PermissionFlagType.WORKFLOWS],
  [ItemPermissionFlag.LOGIC_FUNCTION_DELETE]: [PermissionFlagType.WORKFLOWS],
  [ItemPermissionFlag.LOGIC_FUNCTION_RUN]: [PermissionFlagType.WORKFLOWS],
  [ItemPermissionFlag.AGENT_READ]: [PermissionFlagType.AI],
  [ItemPermissionFlag.AGENT_CREATE]: [PermissionFlagType.AI_SETTINGS],
  [ItemPermissionFlag.AGENT_CREATE_PRIVATE]: [PermissionFlagType.AI_SETTINGS],
  [ItemPermissionFlag.AGENT_UPDATE]: [PermissionFlagType.AI_SETTINGS],
  [ItemPermissionFlag.AGENT_DELETE]: [PermissionFlagType.AI_SETTINGS],
  [ItemPermissionFlag.AGENT_RUN]: [PermissionFlagType.AI],
  [ItemPermissionFlag.WEBHOOK_READ]: [PermissionFlagType.API_KEYS_AND_WEBHOOKS],
  [ItemPermissionFlag.WEBHOOK_CREATE]: [
    PermissionFlagType.API_KEYS_AND_WEBHOOKS,
  ],
  [ItemPermissionFlag.WEBHOOK_UPDATE]: [
    PermissionFlagType.API_KEYS_AND_WEBHOOKS,
  ],
  [ItemPermissionFlag.WEBHOOK_DELETE]: [
    PermissionFlagType.API_KEYS_AND_WEBHOOKS,
  ],
  [ItemPermissionFlag.VIEW_READ]: [],
  [ItemPermissionFlag.VIEW_CREATE]: [PermissionFlagType.VIEWS],
  [ItemPermissionFlag.VIEW_UPDATE]: [PermissionFlagType.VIEWS],
  [ItemPermissionFlag.VIEW_DELETE]: [PermissionFlagType.VIEWS],
  [ItemPermissionFlag.PAGE_READ]: [],
  [ItemPermissionFlag.PAGE_CREATE]: [PermissionFlagType.LAYOUTS],
  [ItemPermissionFlag.PAGE_CREATE_PRIVATE]: [PermissionFlagType.LAYOUTS],
  [ItemPermissionFlag.PAGE_UPDATE]: [PermissionFlagType.LAYOUTS],
  [ItemPermissionFlag.PAGE_DELETE]: [PermissionFlagType.LAYOUTS],
  // DATA_MODEL includes this action for good, so keep that grant when this map goes away
  [ItemPermissionFlag.RECORD_LAYOUT_UPDATE]: [
    PermissionFlagType.LAYOUTS,
    PermissionFlagType.DATA_MODEL,
  ],
  [ItemPermissionFlag.NAVIGATION_UPDATE]: [PermissionFlagType.LAYOUTS],
  [ItemPermissionFlag.FRONT_COMPONENT_CREATE]: [
    PermissionFlagType.APPLICATIONS,
  ],
  [ItemPermissionFlag.FRONT_COMPONENT_UPDATE]: [
    PermissionFlagType.APPLICATIONS,
  ],
  [ItemPermissionFlag.FRONT_COMPONENT_DELETE]: [
    PermissionFlagType.APPLICATIONS,
  ],
  [ItemPermissionFlag.INBOX_CHANNEL_OPEN]: [],
} as const satisfies Record<
  ItemPermissionFlagType,
  readonly PermissionFlagType[]
>;
