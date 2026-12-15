import { isNonEmptyString } from '@sniptt/guards';
import { INBOX_THREAD_PRESET_FILTER } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { INBOX_DEFAULT_SELECTED_THREAD_LIST_SOURCE } from '@/inbox/constants/InboxDefaultSelectedThreadListSource';
import { type InboxSelectedThreadListSource } from '@/inbox/types/InboxSelectedThreadListSource';
import { findInboxChannelOpenViewItem } from '@/inbox/utils/findInboxChannelOpenViewItem';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';
import { InboxChannelAssignmentFilter } from '@/inbox/types/InboxChannelAssignmentFilter';
import { InboxChannelThreadFilter } from '@/inbox/types/InboxChannelThreadFilter';
import { InboxChannelThreadStatus } from '@/inbox/types/InboxChannelThreadStatus';

export const inboxSelectedThreadListSourceState =
  createAtomState<InboxSelectedThreadListSource>({
    key: 'agentChatSelectedThreadListSourceState',
    defaultValue: INBOX_DEFAULT_SELECTED_THREAD_LIST_SOURCE,
    useLocalStorage: true,
    localStorageOptions: { getOnInit: true },
    validateInitFn: (source) => {
      if (source.type === 'presetFilter') {
        return Object.values(INBOX_THREAD_PRESET_FILTER).includes(
          source.presetFilter,
        );
      }

      const channelView = source.channelView;

      return (
        isDefined(channelView) &&
        isNonEmptyString(channelView.channelId) &&
        (isDefined(findInboxChannelOpenViewItem(channelView)) ||
          (Object.values(InboxChannelThreadStatus).includes(
            channelView.channelStatus,
          ) &&
            channelView.assignment === InboxChannelAssignmentFilter.ANY &&
            channelView.filter === InboxChannelThreadFilter.ANY))
      );
    },
  });
