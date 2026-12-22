import { registerEnumType } from '@nestjs/graphql';

export enum InboxActionTarget {
  PERSONAL = 'PERSONAL',
  CHANNEL = 'CHANNEL',
}

registerEnumType(InboxActionTarget, { name: 'AgentChatInboxActionTarget' });
