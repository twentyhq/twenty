import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { buildInboxParticipantMentionResolutionValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-participant-mention-resolution-values.util';

const buildParticipant = (
  mentionsResolvedAt: Date | null,
): AgentChatThreadParticipantRow => ({
  id: 'participant-id',
  threadId: 'thread-id',
  workspaceMemberId: 'workspace-member-id',
  lastReadAt: null,
  archivedAt: null,
  snoozedUntil: null,
  isSubscribed: true,
  lastMentionedAt: new Date('2026-12-09T12:00:00.000Z'),
  mentionsResolvedAt,
  updatedAt: new Date('2026-12-09T10:00:00.000Z'),
});

describe('buildInboxParticipantMentionResolutionValues', () => {
  it('resolves an unresolved mention at the time it was made', () => {
    expect(
      buildInboxParticipantMentionResolutionValues({
        participant: buildParticipant(null),
      }),
    ).toEqual({ mentionsResolvedAt: '2026-12-09T12:00:00.000Z' });
  });

  it.each([
    { participant: null },
    { participant: buildParticipant(new Date('2026-12-09T13:00:00.000Z')) },
  ])('writes nothing without a mention to resolve', ({ participant }) => {
    expect(
      buildInboxParticipantMentionResolutionValues({ participant }),
    ).toBeNull();
  });
});
