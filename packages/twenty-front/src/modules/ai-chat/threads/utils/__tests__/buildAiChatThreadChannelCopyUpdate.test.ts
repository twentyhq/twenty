import { buildAiChatThreadChannelCopyUpdate } from '@/ai-chat/threads/utils/buildAiChatThreadChannelCopyUpdate';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

const NOW = new Date('2026-12-11T09:00:00.000Z');
const SNOOZED_UNTIL = new Date('2026-12-12T09:00:00.000Z');

describe('buildAiChatThreadChannelCopyUpdate', () => {
  it('snoozes the whole batch but only updates loaded threads optimistically', () => {
    const { variables, optimisticUpdates } = buildAiChatThreadChannelCopyUpdate(
      {
        threadIds: ['loaded', 'unloaded'],
        change: {
          action: AgentChatInboxAction.SNOOZE,
          snoozedUntil: SNOOZED_UNTIL,
        },
        isThreadLoaded: (threadId) => threadId === 'loaded',
        now: NOW,
      },
    );

    expect(variables).toEqual({
      threadIds: ['loaded', 'unloaded'],
      action: AgentChatInboxAction.SNOOZE,
      snoozedUntil: SNOOZED_UNTIL.toISOString(),
    });
    expect(optimisticUpdates).toEqual([
      {
        id: 'loaded',
        channelArchivedAt: NOW.toISOString(),
        channelSnoozedUntil: SNOOZED_UNTIL.toISOString(),
      },
    ]);
  });

  it.each([
    {
      action: AgentChatInboxAction.ARCHIVE,
      channelArchivedAt: NOW.toISOString(),
    },
    { action: AgentChatInboxAction.MOVE_TO_INBOX, channelArchivedAt: null },
  ] as const)(
    'clears the snooze on $action',
    ({ action, channelArchivedAt }) => {
      const { variables, optimisticUpdates } =
        buildAiChatThreadChannelCopyUpdate({
          threadIds: ['thread'],
          change: { action },
          isThreadLoaded: () => true,
          now: NOW,
        });

      expect(variables.snoozedUntil).toBeNull();
      expect(optimisticUpdates).toEqual([
        { id: 'thread', channelArchivedAt, channelSnoozedUntil: null },
      ]);
    },
  );
});
