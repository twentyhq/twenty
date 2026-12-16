import { type InboxAction } from '@/ai/types/InboxAction';
import { type InboxState } from '@/ai/types/InboxState';
import { getInboxMentionsResolvedAt } from '@/ai/utils/get-inbox-mentions-resolved-at.util';
import { isDefined } from '@/utils/validation/isDefined';

// What a chat without the member's row reads as: one they can open but do
// not follow, since only taking part in it or filing it follows a chat
const DEFAULT_INBOX_STATE: InboxState = {
  lastReadAt: null,
  archivedAt: null,
  snoozedUntil: null,
  isSubscribed: false,
  lastMentionedAt: null,
  mentionsResolvedAt: null,
};

// Optimistic copy of InboxThreadParticipantService's write
export const applyInboxAction = ({
  participant,
  action,
  now,
  threadLastActivityAt = null,
  snoozedUntil = null,
}: {
  participant: Partial<InboxState> | null | undefined;
  action: InboxAction;
  now: Date;
  threadLastActivityAt?: string | null;
  snoozedUntil?: string | null;
}): InboxState => {
  const state = { ...DEFAULT_INBOX_STATE, ...participant };

  switch (action) {
    // Read up to what the thread holds now, never back
    case 'READ':
      return {
        ...state,
        lastReadAt:
          isDefined(state.lastReadAt) &&
          (!isDefined(threadLastActivityAt) ||
            new Date(state.lastReadAt) > new Date(threadLastActivityAt))
            ? state.lastReadAt
            : threadLastActivityAt,
        mentionsResolvedAt: getInboxMentionsResolvedAt(state),
      };
    case 'UNREAD':
      return { ...state, lastReadAt: null };
    // Filing a chat follows it, so new activity brings it back
    case 'ARCHIVE':
      return {
        ...state,
        mentionsResolvedAt: getInboxMentionsResolvedAt(state),
        archivedAt: now.toISOString(),
        snoozedUntil: null,
        isSubscribed: true,
      };
    // A snooze already due is saved as ended, and a snoozed chat is followed
    // again since it is meant to come back
    case 'SNOOZE':
      return {
        ...state,
        archivedAt:
          isDefined(snoozedUntil) && new Date(snoozedUntil) > now
            ? now.toISOString()
            : null,
        snoozedUntil,
        isSubscribed: true,
      };
    case 'MOVE_TO_INBOX':
      return {
        ...state,
        archivedAt: null,
        snoozedUntil: null,
        isSubscribed: true,
      };
    case 'SUBSCRIBE':
      return { ...state, isSubscribed: true };
    // Files the chat under done until the member is mentioned or writes in it
    case 'UNSUBSCRIBE':
      return {
        ...state,
        mentionsResolvedAt: getInboxMentionsResolvedAt(state),
        isSubscribed: false,
        archivedAt: now.toISOString(),
        snoozedUntil: null,
      };
  }
};
