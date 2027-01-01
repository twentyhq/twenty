import { mergeInboxThreadListIds } from '@/inbox/utils/mergeInboxThreadListIds';

describe('mergeInboxThreadListIds', () => {
  it('replaces the list on refresh, keeping chats added while it ran', () => {
    expect(
      mergeInboxThreadListIds({
        threadIdsBeforeRequest: ['old', 'kept-by-page'],
        currentThreadIds: ['added', 'old', 'kept-by-page'],
        pageThreadIds: ['kept-by-page', 'added', 'new'],
      }),
    ).toEqual(['added', 'kept-by-page', 'new']);
  });
});
