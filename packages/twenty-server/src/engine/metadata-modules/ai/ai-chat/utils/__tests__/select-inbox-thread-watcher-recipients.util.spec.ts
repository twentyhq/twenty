import { INBOX_THREAD_WATCHER_MAX_MEMBER_COUNT } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-watcher-max-member-count.constant';
import { selectInboxThreadWatcherRecipients } from 'src/engine/metadata-modules/ai/ai-chat/utils/select-inbox-thread-watcher-recipients.util';

const buildWatchersOfDistinctMembers = (memberCount: number) =>
  Array.from({ length: memberCount }, (_, index) => ({
    workspaceMemberId: `member-${index}`,
    eventStreamChannelId: `tab-${index}`,
  }));

describe('selectInboxThreadWatcherRecipients', () => {
  it('should group tabs by member, leave the excluded member out and keep three tabs per member', () => {
    const recipients = selectInboxThreadWatcherRecipients({
      watchers: [
        { workspaceMemberId: 'marie', eventStreamChannelId: 'marie-1' },
        { workspaceMemberId: 'thomas', eventStreamChannelId: 'thomas-1' },
        { workspaceMemberId: 'marie', eventStreamChannelId: 'marie-2' },
        { workspaceMemberId: 'marie', eventStreamChannelId: 'marie-3' },
        { workspaceMemberId: 'marie', eventStreamChannelId: 'marie-4' },
        { workspaceMemberId: 'paul', eventStreamChannelId: 'paul-1' },
      ],
      excludedWorkspaceMemberId: 'thomas',
    });

    expect([...recipients]).toEqual([
      ['marie', ['marie-1', 'marie-2', 'marie-3']],
      ['paul', ['paul-1']],
    ]);
  });

  it('should select nobody once more members than the cap watch the thread, the excluded member not counted', () => {
    const watchersAtCap = buildWatchersOfDistinctMembers(
      INBOX_THREAD_WATCHER_MAX_MEMBER_COUNT + 1,
    );

    expect(
      selectInboxThreadWatcherRecipients({
        watchers: watchersAtCap,
        excludedWorkspaceMemberId: 'member-0',
      }).size,
    ).toBe(INBOX_THREAD_WATCHER_MAX_MEMBER_COUNT);
    expect(
      selectInboxThreadWatcherRecipients({ watchers: watchersAtCap }).size,
    ).toBe(0);
  });
});
