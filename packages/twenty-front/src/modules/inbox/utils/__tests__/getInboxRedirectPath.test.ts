import { getInboxRedirectPath } from '@/inbox/utils/getInboxRedirectPath';

describe('getInboxRedirectPath', () => {
  it('falls back to the Inbox list for an invalid thread ID', () => {
    expect(
      getInboxRedirectPath({ threadId: 'invalid', isAiChatInboxEnabled: true }),
    ).toBe('/objects/inboxThreads');
  });

  it('opens the chat composer when Inbox is disabled', () => {
    expect(
      getInboxRedirectPath({ threadId: 'new', isAiChatInboxEnabled: false }),
    ).toBe('/chat/new');
  });
});
