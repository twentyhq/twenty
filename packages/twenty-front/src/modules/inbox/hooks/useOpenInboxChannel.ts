import { useStore } from 'jotai';
import { useCallback } from 'react';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { INBOX_INSTANCE_ID } from '@/inbox/constants/InboxInstanceId';
import { inboxSelectedThreadListSourceState } from '@/inbox/states/inboxSelectedThreadListSourceState';
import { useRefreshShownInboxThreadList } from '@/inbox/hooks/useRefreshShownInboxThreadList';
import { type InboxChannelView } from '@/inbox/types/InboxChannelView';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { InboxChannelAssignmentFilter } from '@/inbox/types/InboxChannelAssignmentFilter';
import { InboxChannelThreadFilter } from '@/inbox/types/InboxChannelThreadFilter';
import { InboxChannelThreadStatus } from '@/inbox/types/InboxChannelThreadStatus';
import { isMatchingPathname } from '~/utils/isMatchingPathname';

export const useOpenInboxChannel = () => {
  const store = useStore();
  const navigate = useNavigateApp();
  const { resetRecordSelection } = useResetRecordSelection(INBOX_INSTANCE_ID);
  const { refreshShownInboxThreadList } = useRefreshShownInboxThreadList();

  const openInboxChannel = useCallback(
    ({
      channelId,
      channelStatus = InboxChannelThreadStatus.OPEN,
      assignment = InboxChannelAssignmentFilter.ANY,
      filter = InboxChannelThreadFilter.ANY,
    }: Pick<InboxChannelView, 'channelId'> &
      Partial<
        Pick<InboxChannelView, 'channelStatus' | 'assignment' | 'filter'>
      >) => {
      resetRecordSelection();
      store.set(inboxSelectedThreadListSourceState.atom, {
        type: 'channel',
        channelView: { channelId, channelStatus, assignment, filter },
      });
      refreshShownInboxThreadList();
      navigate(AppPath.AiChatInbox, { threadId: null }, undefined, {
        replace: isMatchingPathname(
          window.location.pathname,
          getAppPath(AppPath.AiChatInbox, { threadId: null }),
        ),
      });
    },
    [navigate, refreshShownInboxThreadList, resetRecordSelection, store],
  );

  return { openInboxChannel };
};
