import { msg } from '@lingui/core/macro';
import { IconCircleCheck, IconCircleDashed, IconZzz } from 'twenty-ui/icon';

import { InboxChannelThreadStatus } from '@/inbox/types/InboxChannelThreadStatus';

export const INBOX_CHANNEL_NAVIGATION_ITEMS = [
  {
    channelStatus: InboxChannelThreadStatus.OPEN,
    label: msg({ message: 'Open', context: 'Inbox thread status' }),
    Icon: IconCircleDashed,
    countKey: undefined,
  },
  {
    channelStatus: InboxChannelThreadStatus.SNOOZED,
    label: msg`Snoozed`,
    Icon: IconZzz,
    countKey: 'snoozedCount',
  },
  {
    channelStatus: InboxChannelThreadStatus.DONE,
    label: msg`Done`,
    Icon: IconCircleCheck,
    countKey: 'doneCount',
  },
] as const;
