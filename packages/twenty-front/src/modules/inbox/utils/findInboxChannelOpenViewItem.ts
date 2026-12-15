import { INBOX_CHANNEL_OPEN_VIEW_ITEMS } from '@/inbox/constants/InboxChannelOpenViewItems';
import { type InboxChannelView } from '@/inbox/types/InboxChannelView';
import { InboxChannelThreadStatus } from '@/inbox/types/InboxChannelThreadStatus';

export const findInboxChannelOpenViewItem = (
  channelView: Pick<
    InboxChannelView,
    'channelStatus' | 'assignment' | 'filter'
  >,
) =>
  channelView.channelStatus === InboxChannelThreadStatus.OPEN
    ? INBOX_CHANNEL_OPEN_VIEW_ITEMS.find(
        ({ assignment, filter }) =>
          assignment === channelView.assignment &&
          filter === channelView.filter,
      )
    : undefined;
