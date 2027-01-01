import { type TwentyPermissionFlag } from 'twenty-shared/application';
import {
  ItemPermissionFlag,
  PermissionFlagType,
} from 'twenty-shared/constants';

import { GettingStartedStepActionKey } from 'src/engine/core-modules/getting-started/enums/getting-started-step-action-key.enum';

export const GETTING_STARTED_STEP_PERMISSION_FLAGS: Record<
  GettingStartedStepActionKey,
  TwentyPermissionFlag[]
> = {
  [GettingStartedStepActionKey.CONNECT_MAILBOX]: [
    PermissionFlagType.CONNECTED_ACCOUNTS,
  ],
  [GettingStartedStepActionKey.IMPORT_DATA]: [
    PermissionFlagType.IMPORT_CSV,
    PermissionFlagType.AI,
  ],
  [GettingStartedStepActionKey.CUSTOMIZE_DATA_MODEL]: [
    PermissionFlagType.DATA_MODEL,
    PermissionFlagType.AI,
  ],
  [GettingStartedStepActionKey.INSTALL_APP]: [PermissionFlagType.APPLICATIONS],
  [GettingStartedStepActionKey.INVITE_TEAM]: [
    PermissionFlagType.WORKSPACE_MEMBERS,
  ],
  [GettingStartedStepActionKey.BOOK_CALL]: [PermissionFlagType.WORKSPACE],
  [GettingStartedStepActionKey.HANDOVER_DEALS]: [
    ItemPermissionFlag.WORKFLOW_CREATE,
    ItemPermissionFlag.WORKFLOW_CREATE_PRIVATE,
    ItemPermissionFlag.WORKFLOW_UPDATE,
  ],
  [GettingStartedStepActionKey.FOLLOW_UP_DEALS]: [
    ItemPermissionFlag.WORKFLOW_CREATE,
    ItemPermissionFlag.WORKFLOW_CREATE_PRIVATE,
    ItemPermissionFlag.WORKFLOW_UPDATE,
    PermissionFlagType.AI,
  ],
};
