import { mergeInboxThreadListIds } from '@/inbox/utils/mergeInboxThreadListIds';

describe('mergeInboxThreadListIds', () => {
  it('keeps new chats added during refresh once and drops chats no longer listed', () => {
    expect(
      mergeInboxThreadListIds({
        threadIdsBeforeRefresh: ['old', 'kept'],
        currentThreadIds: ['local', 'added', 'old', 'kept'],
        fetchedThreadIds: ['kept', 'added'],
      }),
    ).toEqual(['local', 'added', 'kept']);
  });
});
