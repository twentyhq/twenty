import { getInboxThreadStatus, type InboxState } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { sortAiChatThreadsByLastActivityDesc } from '@/ai-chat/threads/utils/sortAiChatThreadsByLastActivityDesc';
import { type InboxThreadListItemData } from '@/inbox/types/InboxThreadListItemData';

type InboxThreadRecord = AiChatThreadRecord & {
  participants?: (InboxState & { workspaceMemberId: string })[];
};

export const getRecentInboxThreads = ({
  records,
  currentWorkspaceMemberId,
}: {
  records: InboxThreadRecord[];
  currentWorkspaceMemberId: string | undefined;
}): InboxThreadListItemData[] =>
  sortAiChatThreadsByLastActivityDesc(
    records.flatMap(({ participants, ...thread }) => {
      if (isDefined(thread.deletedAt)) {
        return [];
      }

      const participant = participants?.find(
        ({ workspaceMemberId }) =>
          isDefined(currentWorkspaceMemberId) &&
          workspaceMemberId === currentWorkspaceMemberId,
      );
      const { scope, isUnread } = getInboxThreadStatus({
        lastActivityAt: thread.lastActivityAt,
        participant,
      });

      if (isDefined(thread.channelId) && scope === 'NONE') {
        return [];
      }

      return [{ ...thread, isUnread }];
    }),
  );
