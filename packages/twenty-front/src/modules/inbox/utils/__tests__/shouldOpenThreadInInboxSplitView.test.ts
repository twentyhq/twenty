import { InboxThreadConversationType } from 'twenty-shared/ai';

import { shouldOpenThreadInInboxSplitView } from '@/inbox/utils/shouldOpenThreadInInboxSplitView';

describe('shouldOpenThreadInInboxSplitView', () => {
  it('opens direct messages in split view only when Inbox is enabled', () => {
    const conversationType = InboxThreadConversationType.DIRECT_MESSAGE;

    expect(
      shouldOpenThreadInInboxSplitView({
        conversationType,
        isInboxEnabled: true,
      }),
    ).toBe(true);
    expect(
      shouldOpenThreadInInboxSplitView({
        conversationType,
        isInboxEnabled: false,
      }),
    ).toBe(false);
  });

  it.each([InboxThreadConversationType.STANDARD, undefined])(
    'keeps the existing chat behavior for conversation type %s',
    (conversationType) => {
      expect(
        shouldOpenThreadInInboxSplitView({
          conversationType,
          isInboxEnabled: true,
        }),
      ).toBe(false);
    },
  );
});
