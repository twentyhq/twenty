import { type InboxThreadStatus } from 'twenty-shared/ai';

import { getRecentInboxThreads } from '@/inbox/utils/getRecentInboxThreads';

const LAST_ACTIVITY_AT = '2026-11-02T10:00:00.000Z';

const buildThread = ({
  id,
  channelId = null,
}: {
  id: string;
  channelId?: string | null;
}) => ({
  __typename: 'InboxThread',
  id,
  channelId,
  title: 'Planning',
  createdAt: LAST_ACTIVITY_AT,
  updatedAt: LAST_ACTIVITY_AT,
  lastActivityAt: LAST_ACTIVITY_AT,
  deletedAt: null,
});

const buildStatus = (
  status: Partial<InboxThreadStatus>,
): InboxThreadStatus => ({
  scope: 'INBOX',
  isUnread: false,
  isSubscribed: true,
  isMentioned: false,
  isAssignedToMe: false,
  isChannelCopy: false,
  event: null,
  ...status,
});

it('hides the channel threads the member does not follow and carries the unread state', () => {
  expect(
    getRecentInboxThreads({
      records: [
        buildThread({ id: 'unfollowed', channelId: 'channel' }),
        buildThread({ id: 'followed', channelId: 'channel' }),
        buildThread({ id: 'personal' }),
      ],
      threadStatusByThreadId: {
        unfollowed: buildStatus({ scope: 'NONE', isSubscribed: false }),
        followed: buildStatus({ isUnread: true }),
        personal: buildStatus({ scope: 'NONE', isSubscribed: false }),
      },
    }),
  ).toMatchObject([
    { id: 'followed', isUnread: true },
    { id: 'personal', isUnread: false },
  ]);
});

it('leaves out deleted threads', () => {
  expect(
    getRecentInboxThreads({
      records: [
        { ...buildThread({ id: 'deleted' }), deletedAt: LAST_ACTIVITY_AT },
      ],
      threadStatusByThreadId: { deleted: buildStatus({}) },
    }),
  ).toEqual([]);
});
