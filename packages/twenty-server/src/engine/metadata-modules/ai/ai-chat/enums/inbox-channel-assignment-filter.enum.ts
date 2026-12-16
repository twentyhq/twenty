import { registerEnumType } from '@nestjs/graphql';

export enum InboxChannelAssignmentFilter {
  ANY = 'ANY',
  ASSIGNED = 'ASSIGNED',
  UNASSIGNED = 'UNASSIGNED',
  ASSIGNED_TO_ME = 'ASSIGNED_TO_ME',
}

registerEnumType(InboxChannelAssignmentFilter, {
  name: 'AgentChatChannelAssignmentFilter',
});
