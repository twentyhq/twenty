import { INBOX_THREAD_PRESET_FILTER } from 'twenty-shared/ai';
import { InboxChannelAssignmentFilter } from '@/inbox/types/InboxChannelAssignmentFilter';
import { InboxChannelThreadFilter } from '@/inbox/types/InboxChannelThreadFilter';

export const INBOX_CHANNEL_OPEN_VIEW_ITEMS = [
  {
    presetFilter: INBOX_THREAD_PRESET_FILTER.OPEN,
    assignment: InboxChannelAssignmentFilter.ANY,
    filter: InboxChannelThreadFilter.ANY,
    countKey: 'openCount',
  },
  {
    presetFilter: INBOX_THREAD_PRESET_FILTER.NEEDS_INPUT,
    assignment: InboxChannelAssignmentFilter.ANY,
    filter: InboxChannelThreadFilter.NEEDS_INPUT,
    countKey: 'needsInputCount',
  },
  {
    presetFilter: INBOX_THREAD_PRESET_FILTER.MENTIONS,
    assignment: InboxChannelAssignmentFilter.ANY,
    filter: InboxChannelThreadFilter.MENTIONED,
    countKey: 'mentionedCount',
  },
  {
    presetFilter: INBOX_THREAD_PRESET_FILTER.ASSIGNED_TO_ME,
    assignment: InboxChannelAssignmentFilter.ASSIGNED_TO_ME,
    filter: InboxChannelThreadFilter.ANY,
    countKey: 'assignedToMeCount',
  },
  {
    presetFilter: INBOX_THREAD_PRESET_FILTER.ASSIGNED_TO_ANYONE,
    assignment: InboxChannelAssignmentFilter.ASSIGNED,
    filter: InboxChannelThreadFilter.ANY,
    countKey: 'assignedCount',
  },
  {
    presetFilter: INBOX_THREAD_PRESET_FILTER.UNASSIGNED,
    assignment: InboxChannelAssignmentFilter.UNASSIGNED,
    filter: InboxChannelThreadFilter.ANY,
    countKey: 'unassignedCount',
  },
] as const;
