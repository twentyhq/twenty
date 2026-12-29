import { getRecentInboxThreads } from '@/inbox/utils/getRecentInboxThreads';

it('uses only the current member’s participation for channel visibility and unread state', () => {
  const lastActivityAt = '2026-11-02T10:00:00.000Z';
  const thread = {
    __typename: 'InboxThread',
    channelId: 'channel',
    title: 'Planning',
    createdAt: lastActivityAt,
    updatedAt: lastActivityAt,
    lastActivityAt,
    deletedAt: null,
  };
  const otherMember = {
    workspaceMemberId: 'other',
    isSubscribed: true,
    lastReadAt: lastActivityAt,
    archivedAt: null,
    snoozedUntil: null,
    lastMentionedAt: null,
    mentionsResolvedAt: null,
  };
  const ownParticipant = {
    ...otherMember,
    workspaceMemberId: 'me',
    lastReadAt: null,
  };

  expect(
    getRecentInboxThreads({
      currentWorkspaceMemberId: 'me',
      records: [
        { ...thread, id: 'unfollowed', participants: [otherMember] },
        {
          ...thread,
          id: 'followed',
          participants: [otherMember, ownParticipant],
        },
      ],
    }),
  ).toMatchObject([{ id: 'followed', isUnread: true }]);
});
