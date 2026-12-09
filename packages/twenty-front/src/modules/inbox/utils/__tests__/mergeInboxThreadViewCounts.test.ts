import { mergeInboxThreadViewCounts } from '@/inbox/utils/mergeInboxThreadViewCounts';

describe('mergeInboxThreadViewCounts', () => {
  it('replaces fetched counts and keeps the previous count of a failed or uncounted view', () => {
    expect(
      mergeInboxThreadViewCounts({
        previousInboxThreadViewCounts: { open: 12, mentions: 3, done: 7 },
        countedViewIds: ['open', 'mentions', 'snoozed'],
        fetchedCounts: [15, undefined, 0],
      }),
    ).toEqual({ open: 15, mentions: 3, done: 7, snoozed: 0 });
  });
});
