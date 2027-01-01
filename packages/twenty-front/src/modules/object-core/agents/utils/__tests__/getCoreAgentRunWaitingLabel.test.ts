import { getCoreAgentRunWaitingLabel } from '@/object-core/agents/utils/getCoreAgentRunWaitingLabel';

const getLabel = ({
  waitingForWorkspaceMemberId = null,
  waitingForInboxChannelId = null,
}: {
  waitingForWorkspaceMemberId?: string | null;
  waitingForInboxChannelId?: string | null;
}) =>
  getCoreAgentRunWaitingLabel({
    waitingForWorkspaceMemberId,
    waitingForInboxChannelId,
    currentWorkspaceMemberId: 'member-tim',
    workspaceMembers: [
      {
        id: 'member-jane',
        name: { firstName: 'Jane', lastName: 'Austen' },
        userEmail: 'jane@apple.dev',
      },
    ],
    channels: [{ id: 'channel-sales', name: 'Sales' }],
  });

describe('getCoreAgentRunWaitingLabel', () => {
  it.each([
    [
      'the member a run is waiting for',
      { waitingForWorkspaceMemberId: 'member-jane' },
      'Waiting for Jane Austen',
    ],
    [
      'you when you are the one',
      { waitingForWorkspaceMemberId: 'member-tim' },
      'Waiting for you',
    ],
    [
      'the channel a run is waiting for',
      { waitingForInboxChannelId: 'channel-sales' },
      'Waiting for Sales',
    ],
    ['nobody when the run waits for something else', {}, null],
    [
      'nobody when the member is unknown',
      { waitingForWorkspaceMemberId: 'member-gone' },
      null,
    ],
    [
      'nobody when the channel is not accessible',
      { waitingForInboxChannelId: 'channel-private' },
      null,
    ],
  ])('names %s', (_, run, expectedLabel) => {
    expect(getLabel(run)).toBe(expectedLabel);
  });
});
