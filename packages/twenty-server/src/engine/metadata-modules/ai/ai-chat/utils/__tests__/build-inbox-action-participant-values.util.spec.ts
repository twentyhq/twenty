import { AgentChatInboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-action.enum';
import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { buildInboxActionParticipantValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-action-participant-values.util';

const WRITTEN_AT = new Date('2026-12-09T12:00:00.000Z');

const buildParticipant = (
  overrides: Partial<AgentChatThreadParticipantRow> = {},
): AgentChatThreadParticipantRow => ({
  id: 'participant-id',
  threadId: 'thread-id',
  workspaceMemberId: 'workspace-member-id',
  lastReadAt: null,
  archivedAt: null,
  snoozedUntil: null,
  isSubscribed: true,
  lastMentionedAt: null,
  mentionsResolvedAt: null,
  updatedAt: new Date('2026-12-09T10:00:00.000Z'),
  ...overrides,
});

describe('buildInboxActionParticipantValues', () => {
  it('reads one millisecond past the thread activity, since dates drop microseconds', () => {
    expect(
      buildInboxActionParticipantValues({
        action: AgentChatInboxAction.READ,
        participant: null,
        writtenAt: WRITTEN_AT,
        threadLastActivityAt: new Date('2026-12-09T11:00:00.000Z'),
      }),
    ).toMatchObject({ lastReadAt: '2026-12-09T11:00:00.001Z' });
  });

  it('writes the whole state for a member without a row', () => {
    expect(
      buildInboxActionParticipantValues({
        action: AgentChatInboxAction.ARCHIVE,
        participant: null,
        writtenAt: WRITTEN_AT,
      }),
    ).toEqual({
      lastReadAt: null,
      archivedAt: WRITTEN_AT.toISOString(),
      snoozedUntil: null,
      isSubscribed: true,
      lastMentionedAt: null,
      mentionsResolvedAt: null,
    });
  });

  it('writes only the fields the action changes, so a delivery written meanwhile is kept', () => {
    expect(
      buildInboxActionParticipantValues({
        action: AgentChatInboxAction.ARCHIVE,
        participant: buildParticipant({
          lastReadAt: new Date('2026-12-09T09:00:00.000Z'),
          lastMentionedAt: new Date('2026-12-09T08:00:00.000Z'),
        }),
        writtenAt: WRITTEN_AT,
      }),
    ).toEqual({
      archivedAt: WRITTEN_AT.toISOString(),
      mentionsResolvedAt: '2026-12-09T08:00:00.000Z',
    });
  });
});
