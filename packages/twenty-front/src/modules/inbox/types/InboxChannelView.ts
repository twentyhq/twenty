import { type InboxChannelAssignmentFilter } from '@/inbox/types/InboxChannelAssignmentFilter';
import { type InboxChannelThreadFilter } from '@/inbox/types/InboxChannelThreadFilter';
import { type InboxChannelThreadStatus } from '@/inbox/types/InboxChannelThreadStatus';

export type InboxChannelView = {
  channelId: string;
  channelStatus: InboxChannelThreadStatus;
  assignment: InboxChannelAssignmentFilter;
  filter: InboxChannelThreadFilter;
};
