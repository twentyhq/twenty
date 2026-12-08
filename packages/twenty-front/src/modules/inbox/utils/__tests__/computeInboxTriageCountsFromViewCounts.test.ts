import { computeInboxTriageCountsFromViewCounts } from '@/inbox/utils/computeInboxTriageCountsFromViewCounts';

describe('computeInboxTriageCountsFromViewCounts', () => {
  it('reads each count from its view and leaves counts without a view at zero', () => {
    expect(
      computeInboxTriageCountsFromViewCounts({
        personalViewIds: {
          open: 'open',
          needsInput: 'needs-input',
          mentions: 'mentions',
        },
        inboxThreadViewCounts: { open: 12, 'needs-input': 4 },
      }),
    ).toEqual({
      openCount: 12,
      needsInputCount: 4,
      mentionedCount: 0,
      assignedToMeCount: 0,
      assignedCount: 0,
      unassignedCount: 0,
    });
  });
});
