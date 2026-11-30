import { msg } from '@lingui/core/macro';
import { IconCircleCheck, IconCircleDashed, IconZzz } from 'twenty-ui/icon';

import { AgentChatChannelThreadStatus } from '~/generated-metadata/graphql';

export const INBOX_CHANNEL_NAVIGATION_ITEMS = [
  {
    channelStatus: AgentChatChannelThreadStatus.OPEN,
    label: msg({ message: 'Open', context: 'Inbox thread status' }),
    Icon: IconCircleDashed,
    countKey: 'unreadOpenCount',
    unreadKey: 'hasUnreadOpen',
    needsYouKey: 'hasUnreadOpenNeedingYou',
  },
  {
    channelStatus: AgentChatChannelThreadStatus.SNOOZED,
    label: msg`Snoozed`,
    Icon: IconZzz,
    countKey: undefined,
    unreadKey: undefined,
    needsYouKey: undefined,
  },
  {
    channelStatus: AgentChatChannelThreadStatus.DONE,
    label: msg`Done`,
    Icon: IconCircleCheck,
    countKey: undefined,
    unreadKey: undefined,
    needsYouKey: undefined,
  },
] as const;
