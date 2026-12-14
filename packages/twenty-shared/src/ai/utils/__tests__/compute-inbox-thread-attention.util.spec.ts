import { type InboxAttentionLevel } from '@/ai/constants/inbox-attention-levels.const';
import { type InboxAttentionReason } from '@/ai/constants/inbox-attention-reasons.const';
import { type InboxPreferenceKey } from '@/ai/constants/inbox-preference-keys.const';
import { type AgentChatInboxState } from '@/ai/types/AgentChatInboxState';
import { type InboxAttentionPreferences } from '@/ai/types/InboxAttentionPreferences';
import { type InboxPushEvent } from '@/ai/types/InboxPushEvent';
import { type InboxThreadFacts } from '@/ai/types/InboxThreadFacts';
import { type InboxThreadNeed } from '@/ai/types/InboxThreadNeed';
import { computeInboxThreadAttention } from '@/ai/utils/compute-inbox-thread-attention.util';
import { getEffectiveInboxPreferences } from '@/ai/utils/get-effective-inbox-preferences.util';
import { getInboxPushPreferenceKey } from '@/ai/utils/get-inbox-push-preference-key.util';

const WORKSPACE_MEMBER_ID = '20202020-0000-4000-8000-000000000001';
const TEAMMATE_WORKSPACE_MEMBER_ID = '20202020-0000-4000-8000-000000000002';
const CHANNEL_ID = '20202020-0000-4000-8000-000000000004';
const OTHER_CHANNEL_ID = '20202020-0000-4000-8000-000000000005';
const QUESTION_MESSAGE_ID = '20202020-0000-4000-8000-000000000006';

const READ_AT = '2026-12-01T09:00:00.000Z';
const ACTIVITY_AT = '2026-12-01T10:00:00.000Z';
const FILED_AT = '2026-12-01T11:00:00.000Z';
const SNOOZED_UNTIL = '2026-12-01T12:00:00.000Z';

const buildFacts = ({
  participant = {},
  ...thread
}: Partial<Omit<InboxThreadFacts, 'participant'>> & {
  participant?: Partial<AgentChatInboxState>;
} = {}): InboxThreadFacts => ({
  workspaceMemberId: WORKSPACE_MEMBER_ID,
  channelId: null,
  channelArchivedAt: null,
  channelSnoozedUntil: null,
  lastActivityAt: ACTIVITY_AT,
  pendingQuestionMessageId: null,
  assigneeId: null,
  ownerWorkspaceMemberId: TEAMMATE_WORKSPACE_MEMBER_ID,
  directMessageWorkspaceMemberIds: [],
  ...thread,
  participant: {
    lastReadAt: READ_AT,
    archivedAt: null,
    snoozedUntil: null,
    isSubscribed: true,
    lastMentionedAt: null,
    mentionsResolvedAt: null,
    ...participant,
  },
});

const READ = { lastReadAt: ACTIVITY_AT };
const MARKED_UNREAD = { lastReadAt: null };
const MENTIONED = { lastMentionedAt: ACTIVITY_AT };
const NOT_FOLLOWED = { isSubscribed: false, lastReadAt: null };
const ASSIGNED_TO_ME = { assigneeId: WORKSPACE_MEMBER_ID };
const ASSIGNED_TO_TEAMMATE = { assigneeId: TEAMMATE_WORKSPACE_MEMBER_ID };
const OWNED_BY_ME = { ownerWorkspaceMemberId: WORKSPACE_MEMBER_ID };
const QUESTION_OPEN = { pendingQuestionMessageId: QUESTION_MESSAGE_ID };
const IN_CHANNEL = { channelId: CHANNEL_ID };
const DIRECT_MESSAGE = {
  ownerWorkspaceMemberId: null,
  directMessageWorkspaceMemberIds: [
    WORKSPACE_MEMBER_ID,
    TEAMMATE_WORKSPACE_MEMBER_ID,
  ],
};

type InboxAttentionRow = {
  row: string;
  facts: InboxThreadFacts;
  preferences?: InboxAttentionPreferences;
  events: InboxPushEvent[];
  level: InboxAttentionLevel;
  reasons: InboxAttentionReason[];
  need: InboxThreadNeed;
  pushPreferenceKey: InboxPreferenceKey | null;
};

const MATRIX_ROWS: InboxAttentionRow[] = [
  {
    row: 'arrives: new message in a thread you follow, or a teammate gives the last answer',
    facts: buildFacts(),
    events: ['MESSAGE'],
    level: 'GRAY',
    reasons: ['FOLLOWED'],
    need: 'READ',
    pushPreferenceKey: 'FOLLOWED',
  },
  {
    row: 'arrives: reply in a chat assigned to you, or a teammate gives the last answer',
    facts: buildFacts(ASSIGNED_TO_ME),
    events: ['MESSAGE'],
    level: 'RED',
    reasons: ['ASSIGNED'],
    need: 'READ',
    pushPreferenceKey: 'ASSIGNED',
  },
  {
    row: 'arrives: question in a chat assigned to you, also from a background run',
    facts: buildFacts({ ...ASSIGNED_TO_ME, ...QUESTION_OPEN }),
    events: ['MESSAGE', 'QUESTION'],
    level: 'RED',
    reasons: ['ASSIGNED'],
    need: 'INPUT',
    pushPreferenceKey: 'ASSIGNED_INPUT',
  },
  {
    row: 'arrives: question in an old chat you own with nobody assigned',
    facts: buildFacts({ ...OWNED_BY_ME, ...QUESTION_OPEN }),
    events: ['MESSAGE', 'QUESTION'],
    level: 'RED',
    reasons: ['FOLLOWED'],
    need: 'INPUT',
    pushPreferenceKey: 'ASSIGNED_INPUT',
  },
  {
    row: 'arrives: question in a chat of yours that also mentions you',
    facts: buildFacts({
      ...ASSIGNED_TO_ME,
      ...QUESTION_OPEN,
      participant: MENTIONED,
    }),
    events: ['MESSAGE', 'MENTION', 'QUESTION'],
    level: 'RED',
    reasons: ['MENTION', 'ASSIGNED'],
    need: 'INPUT',
    pushPreferenceKey: 'MENTION',
  },
  {
    row: 'arrives: question in a chat that is not yours',
    facts: buildFacts({ ...ASSIGNED_TO_TEAMMATE, ...QUESTION_OPEN }),
    events: ['MESSAGE', 'QUESTION'],
    level: 'GRAY',
    reasons: ['FOLLOWED'],
    need: 'READ',
    pushPreferenceKey: 'FOLLOWED',
  },
  {
    row: 'arrives: question in a chat that is not yours, mentioning you',
    facts: buildFacts({
      ...ASSIGNED_TO_TEAMMATE,
      ...QUESTION_OPEN,
      participant: MENTIONED,
    }),
    events: ['MESSAGE', 'MENTION', 'QUESTION'],
    level: 'RED',
    reasons: ['MENTION'],
    need: 'READ',
    pushPreferenceKey: 'MENTION',
  },
  {
    row: 'arrives: you are mentioned',
    facts: buildFacts({ participant: MENTIONED }),
    events: ['MESSAGE', 'MENTION'],
    level: 'RED',
    reasons: ['MENTION'],
    need: 'READ',
    pushPreferenceKey: 'MENTION',
  },
  {
    row: 'arrives: plain message after a mention was pushed',
    facts: buildFacts({ participant: MENTIONED }),
    events: ['MESSAGE'],
    level: 'RED',
    reasons: ['MENTION'],
    need: 'READ',
    pushPreferenceKey: 'FOLLOWED',
  },
  {
    row: 'arrives: someone assigns you, no message',
    facts: buildFacts({ ...ASSIGNED_TO_ME, participant: MARKED_UNREAD }),
    events: ['ASSIGNMENT'],
    level: 'RED',
    reasons: ['ASSIGNED'],
    need: 'READ',
    pushPreferenceKey: 'ASSIGNED',
  },
  {
    row: 'arrives: plain message while your question is open',
    facts: buildFacts({ ...ASSIGNED_TO_ME, ...QUESTION_OPEN }),
    events: ['MESSAGE'],
    level: 'RED',
    reasons: ['ASSIGNED'],
    need: 'INPUT',
    pushPreferenceKey: 'ASSIGNED',
  },
  {
    row: 'arrives: direct message',
    facts: buildFacts(DIRECT_MESSAGE),
    events: ['MESSAGE'],
    level: 'RED',
    reasons: ['DIRECT_MESSAGE'],
    need: 'READ',
    pushPreferenceKey: 'DIRECT_MESSAGE',
  },
  {
    row: 'arrives: the assistant opens a question in a direct message',
    facts: buildFacts({ ...DIRECT_MESSAGE, ...QUESTION_OPEN }),
    events: ['MESSAGE', 'QUESTION'],
    level: 'RED',
    reasons: ['DIRECT_MESSAGE'],
    need: 'READ',
    pushPreferenceKey: 'DIRECT_MESSAGE',
  },
  {
    row: 'arrives: the assistant opens a question in a chat of yours that you have open',
    facts: buildFacts({
      ...ASSIGNED_TO_ME,
      ...QUESTION_OPEN,
      participant: READ,
    }),
    events: ['MESSAGE', 'QUESTION'],
    level: 'RED',
    reasons: [],
    need: 'INPUT',
    pushPreferenceKey: null,
  },
  {
    row: 'stays until answered: read chat of yours that still needs your input',
    facts: buildFacts({
      ...ASSIGNED_TO_ME,
      ...QUESTION_OPEN,
      participant: READ,
    }),
    events: [],
    level: 'RED',
    reasons: [],
    need: 'INPUT',
    pushPreferenceKey: null,
  },
  {
    row: 'comes back: your snooze ends, nothing new',
    facts: buildFacts({
      participant: { ...READ, snoozedUntil: SNOOZED_UNTIL },
    }),
    events: [],
    level: 'NONE',
    reasons: [],
    need: 'NONE',
    pushPreferenceKey: null,
  },
  {
    row: 'comes back: your snooze ends, a reply brought it back',
    facts: buildFacts({
      participant: { archivedAt: READ_AT, snoozedUntil: SNOOZED_UNTIL },
    }),
    events: [],
    level: 'GRAY',
    reasons: ['FOLLOWED'],
    need: 'READ',
    pushPreferenceKey: null,
  },
  {
    row: 'comes back: channel snooze ends',
    facts: buildFacts({
      ...IN_CHANNEL,
      ...ASSIGNED_TO_ME,
      ...QUESTION_OPEN,
      channelSnoozedUntil: SNOOZED_UNTIL,
    }),
    events: [],
    level: 'RED',
    reasons: ['ASSIGNED'],
    need: 'INPUT',
    pushPreferenceKey: null,
  },
  {
    row: 'clears: you read it, or you send a message',
    facts: buildFacts({ participant: READ }),
    events: [],
    level: 'NONE',
    reasons: [],
    need: 'NONE',
    pushPreferenceKey: null,
  },
  {
    row: 'clears: you file it under Done, even with a question of yours open',
    facts: buildFacts({
      ...ASSIGNED_TO_ME,
      ...QUESTION_OPEN,
      participant: { archivedAt: FILED_AT },
    }),
    events: [],
    level: 'NONE',
    reasons: [],
    need: 'NONE',
    pushPreferenceKey: null,
  },
  {
    row: 'clears: filed Done in the channel, unread question you own',
    facts: buildFacts({
      ...IN_CHANNEL,
      ...OWNED_BY_ME,
      ...QUESTION_OPEN,
      channelArchivedAt: FILED_AT,
    }),
    events: [],
    level: 'GRAY',
    reasons: ['FOLLOWED'],
    need: 'READ',
    pushPreferenceKey: null,
  },
  {
    row: 'clears: filed Done in the channel, unread chat assigned to you keeps its reason',
    facts: buildFacts({
      ...IN_CHANNEL,
      ...ASSIGNED_TO_ME,
      ...QUESTION_OPEN,
      channelArchivedAt: FILED_AT,
    }),
    events: [],
    level: 'RED',
    reasons: ['ASSIGNED'],
    need: 'READ',
    pushPreferenceKey: null,
  },
  {
    row: 'clears: you give the last answer',
    facts: buildFacts({ ...ASSIGNED_TO_ME, participant: READ }),
    events: [],
    level: 'NONE',
    reasons: [],
    need: 'NONE',
    pushPreferenceKey: null,
  },
  {
    row: 'clears: you unsubscribe from a chat assigned to you',
    facts: buildFacts({
      ...QUESTION_OPEN,
      participant: { isSubscribed: false, archivedAt: FILED_AT },
    }),
    events: [],
    level: 'NONE',
    reasons: [],
    need: 'NONE',
    pushPreferenceKey: null,
  },
  {
    row: 'never signals: silent or tools-only agent turn',
    facts: buildFacts({ lastActivityAt: null, participant: MARKED_UNREAD }),
    events: [],
    level: 'NONE',
    reasons: [],
    need: 'NONE',
    pushPreferenceKey: null,
  },
  {
    row: 'never signals: thread in a channel you never opened',
    facts: buildFacts({
      ...IN_CHANNEL,
      ...QUESTION_OPEN,
      participant: NOT_FOLLOWED,
    }),
    events: ['MESSAGE', 'QUESTION'],
    level: 'NONE',
    reasons: [],
    need: 'NONE',
    pushPreferenceKey: null,
  },
];

const FOLLOWED_MUTED_FOR_MEMBER_AND_LOUD_IN_CHANNEL: InboxAttentionPreferences =
  {
    member: { FOLLOWED: { badge: 'NONE', push: false } },
    channels: { [CHANNEL_ID]: { FOLLOWED: { badge: 'RED', push: true } } },
  };

const PREFERENCE_AND_OWNERSHIP_ROWS: InboxAttentionRow[] = [
  {
    row: 'mention badge NONE hides the mention without falling back to gray',
    facts: buildFacts({ participant: MENTIONED }),
    preferences: { member: { MENTION: { badge: 'NONE' } } },
    events: ['MESSAGE', 'MENTION'],
    level: 'NONE',
    reasons: ['MENTION'],
    need: 'READ',
    pushPreferenceKey: 'MENTION',
  },
  {
    row: 'mention badge NONE keeps a question of yours red',
    facts: buildFacts({
      ...OWNED_BY_ME,
      ...QUESTION_OPEN,
      participant: MENTIONED,
    }),
    preferences: { member: { MENTION: { badge: 'NONE' } } },
    events: ['MESSAGE', 'MENTION', 'QUESTION'],
    level: 'RED',
    reasons: ['MENTION'],
    need: 'INPUT',
    pushPreferenceKey: 'MENTION',
  },
  {
    row: 'ASSIGNED_INPUT badge NONE keeps the reasons badge of an unread question',
    facts: buildFacts({ ...ASSIGNED_TO_ME, ...QUESTION_OPEN }),
    preferences: { member: { ASSIGNED_INPUT: { badge: 'NONE' } } },
    events: [],
    level: 'RED',
    reasons: ['ASSIGNED'],
    need: 'INPUT',
    pushPreferenceKey: null,
  },
  {
    row: 'ASSIGNED_INPUT badge NONE leaves an unread question you own gray',
    facts: buildFacts({ ...OWNED_BY_ME, ...QUESTION_OPEN }),
    preferences: { member: { ASSIGNED_INPUT: { badge: 'NONE' } } },
    events: [],
    level: 'GRAY',
    reasons: ['FOLLOWED'],
    need: 'INPUT',
    pushPreferenceKey: null,
  },
  {
    row: 'ASSIGNED_INPUT badge NONE shows nothing for a read question',
    facts: buildFacts({
      ...ASSIGNED_TO_ME,
      ...QUESTION_OPEN,
      participant: READ,
    }),
    preferences: { member: { ASSIGNED_INPUT: { badge: 'NONE' } } },
    events: [],
    level: 'NONE',
    reasons: [],
    need: 'INPUT',
    pushPreferenceKey: null,
  },
  {
    row: 'ASSIGNED_INPUT push off silences your question with ASSIGNED push on',
    facts: buildFacts({ ...ASSIGNED_TO_ME, ...QUESTION_OPEN }),
    preferences: { member: { ASSIGNED_INPUT: { push: false } } },
    events: ['MESSAGE', 'QUESTION'],
    level: 'RED',
    reasons: ['ASSIGNED'],
    need: 'INPUT',
    pushPreferenceKey: null,
  },
  {
    row: 'ASSIGNED_INPUT push off sends the next plain message to ASSIGNED',
    facts: buildFacts({ ...ASSIGNED_TO_ME, ...QUESTION_OPEN }),
    preferences: { member: { ASSIGNED_INPUT: { push: false } } },
    events: ['MESSAGE'],
    level: 'RED',
    reasons: ['ASSIGNED'],
    need: 'INPUT',
    pushPreferenceKey: 'ASSIGNED',
  },
  {
    row: 'ASSIGNED_INPUT push off leaves a question that mentions you to MENTION',
    facts: buildFacts({
      ...ASSIGNED_TO_ME,
      ...QUESTION_OPEN,
      participant: MENTIONED,
    }),
    preferences: { member: { ASSIGNED_INPUT: { push: false } } },
    events: ['MESSAGE', 'MENTION', 'QUESTION'],
    level: 'RED',
    reasons: ['MENTION', 'ASSIGNED'],
    need: 'INPUT',
    pushPreferenceKey: 'MENTION',
  },
  {
    row: 'direct message push off does not fall through to FOLLOWED',
    facts: buildFacts(DIRECT_MESSAGE),
    preferences: { member: { DIRECT_MESSAGE: { push: false } } },
    events: ['MESSAGE'],
    level: 'RED',
    reasons: ['DIRECT_MESSAGE'],
    need: 'READ',
    pushPreferenceKey: null,
  },
  {
    row: 'channel overrides win over member overrides in their channel',
    facts: buildFacts(IN_CHANNEL),
    preferences: FOLLOWED_MUTED_FOR_MEMBER_AND_LOUD_IN_CHANNEL,
    events: ['MESSAGE'],
    level: 'RED',
    reasons: ['FOLLOWED'],
    need: 'READ',
    pushPreferenceKey: 'FOLLOWED',
  },
  {
    row: 'member overrides apply in another channel',
    facts: buildFacts({ channelId: OTHER_CHANNEL_ID }),
    preferences: FOLLOWED_MUTED_FOR_MEMBER_AND_LOUD_IN_CHANNEL,
    events: ['MESSAGE'],
    level: 'NONE',
    reasons: ['FOLLOWED'],
    need: 'READ',
    pushPreferenceKey: null,
  },
  {
    row: 'channel and member overrides merge field by field',
    facts: buildFacts(IN_CHANNEL),
    preferences: {
      member: { FOLLOWED: { badge: 'RED' } },
      channels: { [CHANNEL_ID]: { FOLLOWED: { push: false } } },
    },
    events: ['MESSAGE'],
    level: 'RED',
    reasons: ['FOLLOWED'],
    need: 'READ',
    pushPreferenceKey: null,
  },
  {
    row: 'reassignment moves an open question to you',
    facts: buildFacts({
      ...ASSIGNED_TO_ME,
      ...QUESTION_OPEN,
      participant: MARKED_UNREAD,
    }),
    events: ['ASSIGNMENT'],
    level: 'RED',
    reasons: ['ASSIGNED'],
    need: 'INPUT',
    pushPreferenceKey: 'ASSIGNED',
  },
  {
    row: 'reassignment moves an open question away from you',
    facts: buildFacts({
      ...OWNED_BY_ME,
      ...ASSIGNED_TO_TEAMMATE,
      ...QUESTION_OPEN,
      participant: READ,
    }),
    events: [],
    level: 'NONE',
    reasons: [],
    need: 'NONE',
    pushPreferenceKey: null,
  },
];

const getAttentionAndPushPreferenceKey = ({
  facts,
  preferences,
  events,
}: {
  facts: InboxThreadFacts;
  preferences: InboxAttentionPreferences;
  events: InboxPushEvent[];
}) => {
  const attention = computeInboxThreadAttention({ facts, preferences });

  return {
    ...attention,
    pushPreferenceKey: getInboxPushPreferenceKey({
      attention,
      events,
      effectivePreferences: getEffectiveInboxPreferences({
        preferences,
        channelId: facts.channelId,
      }),
    }),
  };
};

describe('computeInboxThreadAttention', () => {
  describe('matrix walk with code defaults', () => {
    it.each(MATRIX_ROWS)(
      '$row',
      ({ facts, events, level, reasons, need, pushPreferenceKey }) => {
        expect(
          getAttentionAndPushPreferenceKey({ facts, preferences: {}, events }),
        ).toEqual({ level, reasons, need, pushPreferenceKey });
      },
    );
  });

  describe('preferences and question ownership', () => {
    it.each(PREFERENCE_AND_OWNERSHIP_ROWS)(
      '$row',
      ({
        facts,
        preferences = {},
        events,
        level,
        reasons,
        need,
        pushPreferenceKey,
      }) => {
        expect(
          getAttentionAndPushPreferenceKey({ facts, preferences, events }),
        ).toEqual({ level, reasons, need, pushPreferenceKey });
      },
    );
  });

  describe('read thread without an open question, the server skips it', () => {
    const ALL_RED_PREFERENCES: InboxAttentionPreferences = {
      member: {
        DIRECT_MESSAGE: { badge: 'RED' },
        MENTION: { badge: 'RED' },
        ASSIGNED_INPUT: { badge: 'RED' },
        ASSIGNED: { badge: 'RED' },
        FOLLOWED: { badge: 'RED' },
      },
    };

    it.each([
      { row: 'followed', facts: buildFacts({ participant: READ }) },
      {
        row: 'mentioned',
        facts: buildFacts({ participant: { ...READ, ...MENTIONED } }),
      },
      {
        row: 'assigned to me',
        facts: buildFacts({ ...ASSIGNED_TO_ME, participant: READ }),
      },
      {
        row: 'direct message',
        facts: buildFacts({ ...DIRECT_MESSAGE, participant: READ }),
      },
      {
        row: 'my chat in a channel',
        facts: buildFacts({ ...OWNED_BY_ME, ...IN_CHANNEL, participant: READ }),
      },
    ])('never needs attention: $row', ({ facts }) => {
      expect(
        computeInboxThreadAttention({
          facts,
          preferences: ALL_RED_PREFERENCES,
        }).level,
      ).toBe('NONE');
    });
  });
});
