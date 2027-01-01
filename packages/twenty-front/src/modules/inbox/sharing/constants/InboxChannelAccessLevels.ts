import { msg } from '@lingui/core/macro';
import { IconMessage } from 'twenty-ui/icon';

import { type InboxChannelAccessLevel } from '@/inbox/sharing/types/InboxChannelAccessLevel';
import { type SharingAccessLevels } from '@/object-record/record-sharing/types/SharingAccessLevels';

export const INBOX_CHANNEL_ACCESS_LEVELS: SharingAccessLevels<InboxChannelAccessLevel> =
  {
    options: [
      { value: 'PARTICIPANT', label: msg`Participant`, Icon: IconMessage },
    ],
    defaultValue: 'PARTICIPANT',
    everyoneValue: 'PARTICIPANT',
  };
