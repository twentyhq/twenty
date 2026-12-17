import { type InboxAction } from '@/ai/types/InboxAction';
import { type InboxState } from '@/ai/types/InboxState';
import { applyInboxAction } from '@/ai/utils/apply-inbox-action.util';

const NOW = new Date('2026-10-01T10:00:00.000Z');
const EARLIER = '2026-10-01T09:00:00.000Z';
const LATER = '2026-10-01T11:00:00.000Z';

const READ: InboxState = {
  lastReadAt: EARLIER,
  archivedAt: null,
  snoozedUntil: null,
  isSubscribed: true,
  lastMentionedAt: null,
  mentionsResolvedAt: null,
};
const SNOOZED_UNSUBSCRIBED: InboxState = {
  ...READ,
  archivedAt: EARLIER,
  snoozedUntil: LATER,
  isSubscribed: false,
};

// Mirrors what the server's upsert for each action writes
describe('applyInboxAction', () => {
  it.each<
    [
      string,
      InboxState | undefined,
      InboxAction,
      Partial<Parameters<typeof applyInboxAction>[0]>,
      InboxState,
    ]
  >([
    [
      'reads a chat without a row up to its last activity, without following it',
      undefined,
      'READ',
      { threadLastActivityAt: EARLIER },
      { ...READ, isSubscribed: false },
    ],
    [
      'marks a chat without a row unread, without following it',
      undefined,
      'UNREAD',
      {},
      { ...READ, lastReadAt: null, isSubscribed: false },
    ],
    [
      'never moves the read cursor back',
      { ...READ, lastReadAt: LATER },
      'READ',
      { threadLastActivityAt: EARLIER },
      { ...READ, lastReadAt: LATER },
    ],
    ['marks unread', READ, 'UNREAD', {}, { ...READ, lastReadAt: null }],
    [
      'archives and follows the chat again',
      SNOOZED_UNSUBSCRIBED,
      'ARCHIVE',
      {},
      { ...READ, archivedAt: NOW.toISOString() },
    ],
    [
      'snoozes and follows the chat again',
      { ...READ, isSubscribed: false },
      'SNOOZE',
      { snoozedUntil: LATER },
      { ...READ, archivedAt: NOW.toISOString(), snoozedUntil: LATER },
    ],
    [
      'saves as ended a snooze already due',
      READ,
      'SNOOZE',
      { snoozedUntil: EARLIER },
      { ...READ, snoozedUntil: EARLIER },
    ],
    [
      'moves back to the inbox',
      SNOOZED_UNSUBSCRIBED,
      'MOVE_TO_INBOX',
      {},
      READ,
    ],
    ['subscribes', { ...READ, isSubscribed: false }, 'SUBSCRIBE', {}, READ],
    [
      'files an unsubscribed chat under done',
      SNOOZED_UNSUBSCRIBED,
      'UNSUBSCRIBE',
      {},
      { ...READ, archivedAt: NOW.toISOString(), isSubscribed: false },
    ],
  ])('%s', (_, participant, action, options, expected) => {
    expect(
      applyInboxAction({ participant, action, now: NOW, ...options }),
    ).toEqual(expected);
  });

  it.each<InboxAction>(['READ', 'ARCHIVE', 'UNSUBSCRIBE'])(
    'resolves the recorded mention on %s',
    (action) => {
      expect(
        applyInboxAction({
          participant: { ...READ, lastMentionedAt: EARLIER },
          action,
          now: NOW,
        }),
      ).toMatchObject({
        lastMentionedAt: EARLIER,
        mentionsResolvedAt: EARLIER,
      });
    },
  );

  it('keeps a later mention resolution when marking done', () => {
    expect(
      applyInboxAction({
        participant: {
          ...READ,
          lastMentionedAt: EARLIER,
          mentionsResolvedAt: LATER,
        },
        action: 'ARCHIVE',
        now: NOW,
      }).mentionsResolvedAt,
    ).toBe(LATER);
  });

  it.each<InboxAction>(['UNREAD', 'SNOOZE', 'MOVE_TO_INBOX', 'SUBSCRIBE'])(
    'preserves unresolved mentions on %s',
    (action) => {
      expect(
        applyInboxAction({
          participant: { ...READ, lastMentionedAt: EARLIER },
          action,
          now: NOW,
          snoozedUntil: LATER,
        }),
      ).toMatchObject({
        lastMentionedAt: EARLIER,
        mentionsResolvedAt: null,
      });
    },
  );
});
