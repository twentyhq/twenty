import { INBOX_THREAD_WATCHER_MAX_MEMBER_COUNT } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-watcher-max-member-count.constant';
import { INBOX_THREAD_WATCHER_MAX_TAB_COUNT_PER_MEMBER } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-watcher-max-tab-count-per-member.constant';
import { type InboxThreadWatcher } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-watcher.type';

export const selectInboxThreadWatcherRecipients = ({
  watchers,
  excludedWorkspaceMemberId,
}: {
  watchers: InboxThreadWatcher[];
  excludedWorkspaceMemberId?: string;
}): Map<string, string[]> => {
  const eventStreamChannelIdsByWorkspaceMemberId = new Map<string, string[]>();

  for (const { workspaceMemberId, eventStreamChannelId } of watchers) {
    if (workspaceMemberId === excludedWorkspaceMemberId) {
      continue;
    }

    const eventStreamChannelIds =
      eventStreamChannelIdsByWorkspaceMemberId.get(workspaceMemberId) ?? [];

    eventStreamChannelIdsByWorkspaceMemberId.set(
      workspaceMemberId,
      [...eventStreamChannelIds, eventStreamChannelId].slice(
        0,
        INBOX_THREAD_WATCHER_MAX_TAB_COUNT_PER_MEMBER,
      ),
    );
  }

  return eventStreamChannelIdsByWorkspaceMemberId.size >
    INBOX_THREAD_WATCHER_MAX_MEMBER_COUNT
    ? new Map()
    : eventStreamChannelIdsByWorkspaceMemberId;
};
