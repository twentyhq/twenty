import { getInboxThreadChannelStatus } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type InboxChannelView } from '@/inbox/types/InboxChannelView';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { isInboxThreadInChannelThreadFilter } from '@/inbox/utils/isInboxThreadInChannelThreadFilter';
import { InboxChannelAssignmentFilter } from '@/inbox/types/InboxChannelAssignmentFilter';

export const isInboxThreadInChannelView = ({
  thread,
  channelView,
  currentWorkspaceMemberId,
  isMentioned,
}: {
  thread: Pick<
    AiChatThreadRecord,
    | 'deletedAt'
    | 'channelId'
    | 'assigneeId'
    | 'lastActivityAt'
    | 'channelArchivedAt'
    | 'channelSnoozedUntil'
    | 'pendingQuestionMessageId'
  >;
  channelView: InboxChannelView;
  currentWorkspaceMemberId: string | undefined;
  isMentioned: boolean;
}): boolean => {
  if (
    isDefined(thread.deletedAt) ||
    thread.channelId !== channelView.channelId ||
    getInboxThreadChannelStatus(thread) !== channelView.channelStatus ||
    !isInboxThreadInChannelThreadFilter({
      thread,
      filter: channelView.filter,
      isMentioned,
    })
  ) {
    return false;
  }

  switch (channelView.assignment) {
    case InboxChannelAssignmentFilter.ANY:
      return true;
    case InboxChannelAssignmentFilter.ASSIGNED:
      return isDefined(thread.assigneeId);
    case InboxChannelAssignmentFilter.UNASSIGNED:
      return !isDefined(thread.assigneeId);
    case InboxChannelAssignmentFilter.ASSIGNED_TO_ME:
      return (
        isDefined(currentWorkspaceMemberId) &&
        thread.assigneeId === currentWorkspaceMemberId
      );
  }
};
