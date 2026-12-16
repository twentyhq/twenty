import { registerEnumType } from '@nestjs/graphql';

export enum InboxChannelThreadFilter {
  ANY = 'ANY',
  NEEDS_INPUT = 'NEEDS_INPUT',
  MENTIONED = 'MENTIONED',
}

registerEnumType(InboxChannelThreadFilter, {
  name: 'InboxChannelConversationFilter',
});
