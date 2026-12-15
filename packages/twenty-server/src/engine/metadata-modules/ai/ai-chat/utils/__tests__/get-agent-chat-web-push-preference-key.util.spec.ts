import { getAgentChatWebPushPreferenceKey } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-agent-chat-web-push-preference-key.util';

const ME = 'member-me';
const FELIX = 'member-felix';
const OWNER = 'member-owner';

const MESSAGE_EVENT = {
  kind: 'MESSAGE' as const,
  lastActivityAt: '2026-12-08T10:00:00.000Z',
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
    hasUnalertedQuestion: false,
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

  it('should push the open question of a chat assigned to the member until it was alerted', () => {
    const assignedThreadWithQuestion = {
      ...thread,
      assigneeId: ME,
      pendingQuestionMessageId: 'question-1',
    };

    expect(
      getKey({
        thread: assignedThreadWithQuestion,
        hasUnalertedQuestion: true,
      }),
    ).toBe('ASSIGNED_INPUT');
    expect(getKey({ thread: assignedThreadWithQuestion })).toBe('ASSIGNED');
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
