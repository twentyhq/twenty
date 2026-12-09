import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { buildInboxParticipantAssignedValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-participant-assigned-values.util';

const PARTICIPANT: AgentChatThreadParticipantRow = {
  id: 'participant-id',
  threadId: 'thread-id',
  workspaceMemberId: 'workspace-member-id',
  lastReadAt: new Date('2026-12-09T11:00:00.000Z'),
  archivedAt: new Date('2026-12-09T11:00:00.000Z'),
  snoozedUntil: null,
  isSubscribed: false,
  lastMentionedAt: null,
  mentionsResolvedAt: null,
  updatedAt: new Date('2026-12-09T10:00:00.000Z'),
};

describe('buildInboxParticipantAssignedValues', () => {
  it.each([
    { isSelfAssigned: true, expectedReadState: {} },
    { isSelfAssigned: false, expectedReadState: { lastReadAt: null } },
  ])(
    'keeps the read cursor only for a self-assignment: $isSelfAssigned',
    ({ isSelfAssigned, expectedReadState }) => {
      expect(
        buildInboxParticipantAssignedValues({
          participant: PARTICIPANT,
          isSelfAssigned,
          threadLastActivityAt: '2026-12-09T12:00:00.000Z',
        }),
      ).toEqual({
        ...expectedReadState,
        archivedAt: null,
        snoozedUntil: null,
        isSubscribed: true,
      });
    },
  );

  it('reads a self-assigned chat past its activity for a member without a row', () => {
    expect(
      buildInboxParticipantAssignedValues({
        participant: null,
        isSelfAssigned: true,
        threadLastActivityAt: '2026-12-09T12:00:00.000Z',
      }),
    ).toEqual({ lastReadAt: '2026-12-09T12:00:00.001Z', isSubscribed: true });
  });
});
