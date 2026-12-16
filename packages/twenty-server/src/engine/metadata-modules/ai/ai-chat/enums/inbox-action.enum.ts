import { registerEnumType } from '@nestjs/graphql';

import { type InboxAction as SharedInboxAction } from 'twenty-shared/ai';

export enum InboxAction {
  READ = 'READ',
  UNREAD = 'UNREAD',
  ARCHIVE = 'ARCHIVE',
  SNOOZE = 'SNOOZE',
  MOVE_TO_INBOX = 'MOVE_TO_INBOX',
  SUBSCRIBE = 'SUBSCRIBE',
  UNSUBSCRIBE = 'UNSUBSCRIBE',
}

registerEnumType(InboxAction, { name: 'AgentChatInboxAction' });

// Fails to compile when an action is added on only one side
const _assertActionsMatchShared: Record<SharedInboxAction, InboxAction> =
  InboxAction;
