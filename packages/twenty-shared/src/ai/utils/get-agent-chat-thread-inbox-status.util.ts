import { type AgentChatInboxState } from '@/ai/types/AgentChatInboxState';
import { type AgentChatThreadInboxStatus } from '@/ai/types/AgentChatThreadInboxStatus';
import { isAgentChatMentionUnresolved } from '@/ai/utils/is-agent-chat-mention-unresolved.util';
import { isInboxThreadUnread } from '@/ai/utils/is-inbox-thread-unread.util';
import { isDefined } from '@/utils/validation/isDefined';

const isAfter = (date: string, dateToCompare: string): boolean =>
  new Date(date) > new Date(dateToCompare);

// Activity and archiving have different writers and are compared rather than
// folded into a status, so a message landing right after an archive brings the
// thread back whichever write committed last. Snooze is an archive with a
// wake-up time; the server unarchives the thread when it passes and keeps the
// snooze as what brought it back. A member who unsubscribed keeps the thread
// under done whatever happens in it. A chat the member can open but does not
// follow stays out of their inbox until they take part in it or file it, and
// only has unread messages once they have opened it.
// Keep in sync with turnViewPresetFilterIntoRecordGqlOperationFilter, which loads the tabs from the server.
export const getAgentChatThreadInboxStatus = ({
  lastActivityAt,
  participant,
}: {
  lastActivityAt: string | null | undefined;
  participant: AgentChatInboxState | undefined;
}): Omit<AgentChatThreadInboxStatus, 'isAssignedToMe' | 'isChannelCopy'> => {
  const isUnread =
    isDefined(participant) &&
    isInboxThreadUnread({
      lastActivityAt: lastActivityAt ?? null,
      participant,
    });
  const isSubscribed = participant?.isSubscribed ?? false;
  const isMentioned = isAgentChatMentionUnresolved({
    lastMentionedAt: participant?.lastMentionedAt,
    mentionsResolvedAt: participant?.mentionsResolvedAt,
  });
  const archivedAt = participant?.archivedAt;
  const snoozedUntil = participant?.snoozedUntil;

  if (!isSubscribed && !isDefined(archivedAt)) {
    return {
      scope: 'NONE',
      isUnread,
      isSubscribed,
      isMentioned,
      event: null,
    };
  }

  if (!isSubscribed) {
    return {
      scope: 'ARCHIVED',
      isUnread,
      isSubscribed,
      isMentioned,
      event: isDefined(archivedAt)
        ? { type: 'UNSUBSCRIBED', at: archivedAt }
        : null,
    };
  }

  if (!isDefined(archivedAt)) {
    return {
      scope: 'INBOX',
      isUnread,
      isSubscribed,
      isMentioned,
      event:
        isDefined(snoozedUntil) &&
        !(isDefined(lastActivityAt) && isAfter(lastActivityAt, snoozedUntil))
          ? { type: 'SNOOZE_ENDED', at: snoozedUntil }
          : null,
    };
  }

  if (isDefined(lastActivityAt) && isAfter(lastActivityAt, archivedAt)) {
    return {
      scope: 'INBOX',
      isUnread,
      isSubscribed,
      isMentioned,
      event: null,
    };
  }

  if (!isDefined(snoozedUntil)) {
    return {
      scope: 'ARCHIVED',
      isUnread,
      isSubscribed,
      isMentioned,
      event: { type: 'DONE', at: archivedAt },
    };
  }

  return {
    scope: 'SNOOZED',
    isUnread,
    isSubscribed,
    isMentioned,
    event: { type: 'SNOOZED', at: snoozedUntil },
  };
};
