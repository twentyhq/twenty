import { getNewerAiChatThreadParticipants } from '@/ai-chat/threads/utils/getNewerAiChatThreadParticipants';

const HELD_PARTICIPANT = {
  __typename: 'AgentChatThreadParticipant' as const,
  id: 'participant',
  threadId: 'thread',
  lastReadAt: null,
  archivedAt: null,
  snoozedUntil: null,
  isSubscribed: true,
  lastMentionedAt: null,
  mentionsResolvedAt: null,
  updatedAt: '2026-10-01T10:00:00.000Z',
};

describe('getNewerAiChatThreadParticipants', () => {
  it('takes a row for a thread it holds nothing for', () => {
    const otherParticipant = { ...HELD_PARTICIPANT, threadId: 'other' };

    expect(
      getNewerAiChatThreadParticipants({
        heldParticipantsByThreadId: { thread: HELD_PARTICIPANT },
        participants: [otherParticipant],
      }),
    ).toEqual([otherParticipant]);
  });

  it('takes a row changed after the one it holds', () => {
    const newerParticipant = {
      ...HELD_PARTICIPANT,
      updatedAt: '2026-10-01T10:05:00.000Z',
    };

    expect(
      getNewerAiChatThreadParticipants({
        heldParticipantsByThreadId: { thread: HELD_PARTICIPANT },
        participants: [newerParticipant],
      }),
    ).toEqual([newerParticipant]);
  });

  it('drops a row no newer than the one it holds, like a replayed cached row', () => {
    expect(
      getNewerAiChatThreadParticipants({
        heldParticipantsByThreadId: { thread: HELD_PARTICIPANT },
        participants: [
          { ...HELD_PARTICIPANT, lastReadAt: HELD_PARTICIPANT.updatedAt },
        ],
      }),
    ).toEqual([]);
  });
});
