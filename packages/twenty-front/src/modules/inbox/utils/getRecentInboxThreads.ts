import { type InboxThreadStatus } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type LoadedAiChatThread } from '@/ai-chat/threads/types/LoadedAiChatThread';
import { sortAiChatThreadsByLastActivityDesc } from '@/ai-chat/threads/utils/sortAiChatThreadsByLastActivityDesc';
import { type InboxThreadListItemData } from '@/inbox/types/InboxThreadListItemData';

export const getRecentInboxThreads = ({
  records,
  threadStatusByThreadId,
}: {
  records: LoadedAiChatThread[];
  threadStatusByThreadId: Record<string, InboxThreadStatus>;
}): InboxThreadListItemData[] =>
  sortAiChatThreadsByLastActivityDesc(
    records.flatMap(({ participants: _participants, ...thread }) => {
      const threadStatus = threadStatusByThreadId[thread.id];

      if (
        isDefined(thread.deletedAt) ||
        (isDefined(thread.channelId) && threadStatus.scope === 'NONE')
      ) {
        return [];
      }

      return [{ ...thread, isUnread: threadStatus.isUnread }];
    }),
  );
