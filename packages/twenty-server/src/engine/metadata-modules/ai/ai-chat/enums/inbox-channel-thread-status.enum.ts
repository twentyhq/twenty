import { registerEnumType } from '@nestjs/graphql';

export enum InboxChannelThreadStatus {
  OPEN = 'OPEN',
  SNOOZED = 'SNOOZED',
  DONE = 'DONE',
}

registerEnumType(InboxChannelThreadStatus, {
  name: 'InboxChannelConversationStatus',
});
