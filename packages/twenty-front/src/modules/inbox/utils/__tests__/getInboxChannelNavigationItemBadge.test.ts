import { type InboxChannelSummary } from '@/inbox/types/InboxChannelSummary';
import { getInboxChannelNavigationItemBadge } from '@/inbox/utils/getInboxChannelNavigationItemBadge';
import {
  AgentChatChannelThreadStatus,
  InboxAttentionLevel,
} from '~/generated-metadata/graphql';

const SUMMARY: InboxChannelSummary = {
  openCount: 6,
  needsInputCount: 2,
  mentionedCount: 0,
  assignedToMeCount: 1,
  assignedCount: 0,
  unassignedCount: 0,
  snoozedCount: 3,
  doneCount: 4,
};

const ATTENTION = { count: 2, level: InboxAttentionLevel.RED };

describe('getInboxChannelNavigationItemBadge', () => {
  it('shows the channel attention on Open', () => {
    expect(
      getInboxChannelNavigationItemBadge({
        channelStatus: AgentChatChannelThreadStatus.OPEN,
        summary: SUMMARY,
        attention: ATTENTION,
      }),
    ).toEqual(ATTENTION);
  });

  it.each([
    [AgentChatChannelThreadStatus.SNOOZED, 3],
    [AgentChatChannelThreadStatus.DONE, 4],
  ])('shows the %s count without attention', (channelStatus, count) => {
    expect(
      getInboxChannelNavigationItemBadge({
        channelStatus,
        summary: SUMMARY,
        attention: ATTENTION,
      }),
    ).toEqual({ count, level: InboxAttentionLevel.NONE });
  });

  it('shows nothing on Snoozed or Done without a summary', () => {
    expect(
      getInboxChannelNavigationItemBadge({
        channelStatus: AgentChatChannelThreadStatus.SNOOZED,
        summary: undefined,
        attention: ATTENTION,
      }),
    ).toBeUndefined();
  });
});
