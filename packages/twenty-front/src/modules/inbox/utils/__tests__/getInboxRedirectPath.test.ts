import { getInboxRedirectPath } from '@/inbox/utils/getInboxRedirectPath';

const THREAD_ID = '20202020-0000-4000-8000-000000000001';

describe('getInboxRedirectPath', () => {
  it.each([
    { threadId: undefined, expectedPath: '/objects/inboxThreads' },
    { threadId: THREAD_ID, expectedPath: `/object/inboxThread/${THREAD_ID}` },
    { threadId: 'invalid', expectedPath: '/objects/inboxThreads' },
    { threadId: 'new', expectedPath: null },
  ])('resolves the Inbox route for $threadId', ({ threadId, expectedPath }) => {
    expect(getInboxRedirectPath({ threadId, isAiChatInboxEnabled: true })).toBe(
      expectedPath,
    );
  });

  it.each([
    { threadId: undefined, expectedPath: '/chat' },
    { threadId: THREAD_ID, expectedPath: `/chat/${THREAD_ID}` },
    { threadId: 'new', expectedPath: '/chat/new' },
  ])(
    'keeps the chat route for $threadId with Inbox disabled',
    ({ threadId, expectedPath }) => {
      expect(
        getInboxRedirectPath({ threadId, isAiChatInboxEnabled: false }),
      ).toBe(expectedPath);
    },
  );
});
