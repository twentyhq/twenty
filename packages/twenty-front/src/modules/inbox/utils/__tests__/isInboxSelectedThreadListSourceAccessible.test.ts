import { INBOX_THREAD_PRESET_FILTER } from 'twenty-shared/ai';

import { type InboxSelectedThreadListSource } from '@/inbox/types/InboxSelectedThreadListSource';
import { isInboxSelectedThreadListSourceAccessible } from '@/inbox/utils/isInboxSelectedThreadListSourceAccessible';
import { InboxChannelAssignmentFilter } from '@/inbox/types/InboxChannelAssignmentFilter';
import { InboxChannelThreadFilter } from '@/inbox/types/InboxChannelThreadFilter';
import { InboxChannelThreadStatus } from '@/inbox/types/InboxChannelThreadStatus';

const SALES_CHANNEL_SOURCE: InboxSelectedThreadListSource = {
  type: 'channel',
  channelView: {
    channelId: 'sales',
    channelStatus: InboxChannelThreadStatus.OPEN,
    assignment: InboxChannelAssignmentFilter.ANY,
    filter: InboxChannelThreadFilter.ANY,
  },
};

describe('isInboxSelectedThreadListSourceAccessible', () => {
  it('keeps a preset filter whatever the channels are', () => {
    expect(
      isInboxSelectedThreadListSourceAccessible({
        source: {
          type: 'presetFilter',
          presetFilter: INBOX_THREAD_PRESET_FILTER.DONE,
        },
        channels: [],
      }),
    ).toBe(true);
  });

  it('keeps a channel the member can access', () => {
    expect(
      isInboxSelectedThreadListSourceAccessible({
        source: SALES_CHANNEL_SOURCE,
        channels: [{ id: 'sales', isAccessible: true }],
      }),
    ).toBe(true);
  });

  it.each([
    ['is gone', []],
    ['is no longer accessible', [{ id: 'sales', isAccessible: false }]],
  ])('drops a channel that %s', (_case, channels) => {
    expect(
      isInboxSelectedThreadListSourceAccessible({
        source: SALES_CHANNEL_SOURCE,
        channels,
      }),
    ).toBe(false);
  });
});
