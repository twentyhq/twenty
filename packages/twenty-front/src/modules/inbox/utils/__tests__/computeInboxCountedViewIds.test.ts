import { type InboxSummaryViewIds } from '@/inbox/types/InboxSummaryViewIds';
import { computeInboxCountedViewIds } from '@/inbox/utils/computeInboxCountedViewIds';

const INBOX_SUMMARY_VIEW_IDS: InboxSummaryViewIds = {
  personal: {
    open: 'open',
    needsInput: 'needs-input',
    mentions: 'mentions',
    assignedToMe: 'assigned-to-me',
  },
  byChannelId: {
    sales: { open: 'sales-open', snoozed: 'sales-snoozed', done: 'sales-done' },
    support: { open: 'support-open', done: 'support-done' },
  },
};

describe('computeInboxCountedViewIds', () => {
  it('counts the personal views only when no channel is selected', () => {
    expect(
      computeInboxCountedViewIds({
        inboxSummaryViewIds: INBOX_SUMMARY_VIEW_IDS,
        selectedChannelId: undefined,
      }),
    ).toEqual(['open', 'needs-input', 'mentions', 'assigned-to-me']);
  });

  it('also counts the views of the selected channel, and no other channel', () => {
    expect(
      computeInboxCountedViewIds({
        inboxSummaryViewIds: INBOX_SUMMARY_VIEW_IDS,
        selectedChannelId: 'sales',
      }),
    ).toEqual([
      'open',
      'needs-input',
      'mentions',
      'assigned-to-me',
      'sales-open',
      'sales-snoozed',
      'sales-done',
    ]);
  });
});
