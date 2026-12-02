import { getAgentChatUnreadLastReadAt } from '@/ai/utils/get-agent-chat-unread-last-read-at.util';

const LAST_ACTIVITY_AT = '2026-10-01T10:00:00.000Z';

describe('getAgentChatUnreadLastReadAt', () => {
  it.each([
    [
      'moves a read position back to just before the last activity',
      LAST_ACTIVITY_AT,
      LAST_ACTIVITY_AT,
      '2026-10-01T09:59:59.999Z',
    ],
    [
      'keeps a position already before the last activity',
      '2026-10-01T09:00:00.000Z',
      LAST_ACTIVITY_AT,
      '2026-10-01T09:00:00.000Z',
    ],
    [
      'keeps a chat never read without a position',
      null,
      LAST_ACTIVITY_AT,
      null,
    ],
    [
      'keeps the position of a chat without activity',
      LAST_ACTIVITY_AT,
      null,
      LAST_ACTIVITY_AT,
    ],
  ])('%s', (_, lastReadAt, threadLastActivityAt, expected) => {
    expect(
      getAgentChatUnreadLastReadAt({ lastReadAt, threadLastActivityAt }),
    ).toBe(expected);
  });
});
