import { buildInboxDirectMessageUnreadMessageCountsByThreadId } from '@/inbox/utils/buildInboxDirectMessageUnreadMessageCountsByThreadId';

describe('buildInboxDirectMessageUnreadMessageCountsByThreadId', () => {
  it('keys each unread message count by its direct message', () => {
    expect(
      buildInboxDirectMessageUnreadMessageCountsByThreadId([
        { threadId: 'first', unreadMessageCount: 2 },
        { threadId: 'second', unreadMessageCount: 1 },
      ]),
    ).toEqual({ first: 2, second: 1 });
  });
});
