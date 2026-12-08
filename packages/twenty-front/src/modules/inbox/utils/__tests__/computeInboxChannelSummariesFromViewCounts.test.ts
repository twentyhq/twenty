import { computeInboxChannelSummariesFromViewCounts } from '@/inbox/utils/computeInboxChannelSummariesFromViewCounts';

describe('computeInboxChannelSummariesFromViewCounts', () => {
  it('builds one summary per channel from the counts of its views', () => {
    expect(
      computeInboxChannelSummariesFromViewCounts({
        channelViewIdsByChannelId: {
          sales: {
            open: 'sales-open',
            mentions: 'sales-mentions',
            snoozed: 'sales-snoozed',
            done: 'sales-done',
          },
          support: { open: 'support-open' },
        },
        inboxThreadViewCounts: {
          'sales-open': 6,
          'sales-mentions': 1,
          'sales-snoozed': 3,
          'sales-done': 9,
        },
      }),
    ).toEqual({
      sales: {
        openCount: 6,
        needsInputCount: 0,
        mentionedCount: 1,
        assignedToMeCount: 0,
        assignedCount: 0,
        unassignedCount: 0,
        snoozedCount: 3,
        doneCount: 9,
      },
      support: expect.objectContaining({ openCount: 0, doneCount: 0 }),
    });
  });
});
