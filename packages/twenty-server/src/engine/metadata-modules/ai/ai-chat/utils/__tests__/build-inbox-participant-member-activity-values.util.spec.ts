import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { buildInboxParticipantMemberActivityValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-participant-member-activity-values.util';

const LAST_ACTIVITY_AT = '2026-12-09T12:00:00.000Z';

const buildParticipant = (
  lastReadAt: Date | null,
): AgentChatThreadParticipantRow => ({
  id: 'participant-id',
  threadId: 'thread-id',
  workspaceMemberId: 'workspace-member-id',
  lastReadAt,
  archivedAt: new Date('2026-12-09T11:00:00.000Z'),
  snoozedUntil: null,
  isSubscribed: false,
  lastMentionedAt: null,
  mentionsResolvedAt: null,
  updatedAt: new Date('2026-12-09T10:00:00.000Z'),
});

describe('buildInboxParticipantMemberActivityValues', () => {
  it('brings the chat back and reads up to the activity the member created', () => {
    expect(
      buildInboxParticipantMemberActivityValues({
        participant: buildParticipant(new Date('2026-12-09T11:00:00.000Z')),
        lastActivityAt: LAST_ACTIVITY_AT,
      }),
    ).toEqual({
      lastReadAt: LAST_ACTIVITY_AT,
      archivedAt: null,
      snoozedUntil: null,
      isSubscribed: true,
    });
  });

  it('never moves a read cursor back', () => {
    expect(
      buildInboxParticipantMemberActivityValues({
        participant: buildParticipant(new Date('2026-12-09T13:00:00.000Z')),
        lastActivityAt: LAST_ACTIVITY_AT,
      }),
    ).not.toHaveProperty('lastReadAt');
  });
});
