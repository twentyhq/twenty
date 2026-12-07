import { getAgentChatWebPushPreferenceKey } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-agent-chat-web-push-preference-key.util';

const ME = 'member-me';
const FELIX = 'member-felix';
const OWNER = 'member-owner';

const MESSAGE_EVENT = {
  kind: 'MESSAGE' as const,
  lastActivityAt: '2026-12-08T10:00:00.000Z',
  questionMessageId: null,
};

const thread = {
  lastActivityAt: '2026-12-08T10:00:00.000Z',
  pendingQuestionMessageId: null,
  assigneeId: null,
  workspaceMemberId: OWNER,
  directMessageFirstWorkspaceMemberId: null,
  directMessageSecondWorkspaceMemberId: null,
  lastMessageSenderWorkspaceMemberId: FELIX,
};

const unreadFollowedParticipant = {
  lastReadAt: null,
  archivedAt: null,
  snoozedUntil: null,
  isSubscribed: true,
  lastMentionedAt: null,
  mentionsResolvedAt: null,
};

const getKey = (
  overrides: Partial<Parameters<typeof getAgentChatWebPushPreferenceKey>[0]>,
) =>
  getAgentChatWebPushPreferenceKey({
    event: MESSAGE_EVENT,
    thread,
    workspaceMemberId: ME,
    participant: unreadFollowedParticipant,
    preferences: {},
    hasUnalertedMention: false,
    ...overrides,
  });

describe('getAgentChatWebPushPreferenceKey', () => {
  it('should push a message from someone else in a followed chat', () => {
    expect(getKey({})).toBe('FOLLOWED');
  });

  it('should not push the member their own message', () => {
    expect(
      getKey({ thread: { ...thread, lastMessageSenderWorkspaceMemberId: ME } }),
    ).toBeNull();
  });

  it('should push the open question of a chat assigned to the member', () => {
    expect(
      getKey({
        event: { ...MESSAGE_EVENT, questionMessageId: 'question-1' },
        thread: {
          ...thread,
          assigneeId: ME,
          pendingQuestionMessageId: 'question-1',
        },
      }),
    ).toBe('ASSIGNED_INPUT');
  });

  it('should push a plain assigned message once the question is answered', () => {
    expect(
      getKey({
        event: { ...MESSAGE_EVENT, questionMessageId: 'question-1' },
        thread: { ...thread, assigneeId: ME },
      }),
    ).toBe('ASSIGNED');
  });

  it('should push an assignment to the assignee', () => {
    expect(
      getKey({
        event: {
          kind: 'ASSIGNMENT',
          assigneeWorkspaceMemberId: ME,
          assignerWorkspaceMemberId: FELIX,
          assignedAt: '2026-12-08T10:00:05.000Z',
        },
        thread: { ...thread, assigneeId: ME },
      }),
    ).toBe('ASSIGNED');
  });

  it('should not push an assignment to another member', () => {
    expect(
      getKey({
        event: {
          kind: 'ASSIGNMENT',
          assigneeWorkspaceMemberId: FELIX,
          assignerWorkspaceMemberId: OWNER,
          assignedAt: '2026-12-08T10:00:05.000Z',
        },
        thread: { ...thread, assigneeId: FELIX },
      }),
    ).toBeNull();
  });

  it('should push an unalerted mention', () => {
    expect(
      getKey({
        participant: {
          ...unreadFollowedParticipant,
          lastMentionedAt: '2026-12-08T10:00:00.000Z',
        },
        hasUnalertedMention: true,
      }),
    ).toBe('MENTION');
  });
});
