import { isAiChatThreadAttentionInputUpdate } from '@/ai-chat/threads/utils/isAiChatThreadAttentionInputUpdate';

const THREAD_ID = 'thread';

describe('isAiChatThreadAttentionInputUpdate', () => {
  it.each([
    { lastActivityAt: '2026-12-08T10:00:00.000Z' },
    { assigneeId: 'member' },
    { workspaceMemberId: 'member' },
    { pendingQuestionMessageId: null },
    { channelId: 'channel' },
    { channelArchivedAt: '2026-12-08T10:00:00.000Z' },
    { channelSnoozedUntil: null },
    { deletedAt: null },
  ])('refreshes attention when %o changes', (changedFields) => {
    expect(
      isAiChatThreadAttentionInputUpdate({ id: THREAD_ID, ...changedFields }),
    ).toBe(true);
  });

  it('ignores usage-only updates', () => {
    expect(
      isAiChatThreadAttentionInputUpdate({
        id: THREAD_ID,
        totalInputTokens: 1200,
        totalOutputTokens: 300,
        updatedAt: '2026-12-08T10:00:00.000Z',
      }),
    ).toBe(false);
  });
});
