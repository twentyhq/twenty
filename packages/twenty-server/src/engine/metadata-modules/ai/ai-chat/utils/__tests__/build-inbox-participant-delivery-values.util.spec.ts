import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { buildInboxParticipantDeliveryValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-participant-delivery-values.util';

const PARTICIPANT: AgentChatThreadParticipantRow = {
  id: 'participant-id',
  threadId: 'thread-id',
  workspaceMemberId: 'workspace-member-id',
  lastReadAt: new Date('2026-12-09T11:00:00.000Z'),
  archivedAt: new Date('2026-12-09T11:00:00.000Z'),
  snoozedUntil: null,
  isSubscribed: false,
  lastMentionedAt: new Date('2026-12-09T13:00:00.000Z'),
  mentionsResolvedAt: null,
  updatedAt: new Date('2026-12-09T10:00:00.000Z'),
};

const CURRENT_TIME = '2026-12-09T12:00:00.000Z';

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(CURRENT_TIME));
});

afterEach(() => {
  jest.useRealTimers();
});

describe('buildInboxParticipantDeliveryValues', () => {
  it('keeps a new mention later than the stored one', () => {
    expect(
      buildInboxParticipantDeliveryValues({
        participant: PARTICIPANT,
        isMentioned: true,
      }),
    ).toMatchObject({ lastMentionedAt: '2026-12-09T13:00:00.001Z' });
  });

  it('brings the chat back unread without touching mentions on a plain delivery', () => {
    expect(
      buildInboxParticipantDeliveryValues({
        participant: PARTICIPANT,
        isMentioned: false,
      }),
    ).toEqual({
      lastReadAt: null,
      archivedAt: null,
      snoozedUntil: null,
      isSubscribed: true,
    });
  });
});
